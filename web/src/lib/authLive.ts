import { useEffect, useRef, useState } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useLive } from '@/store/liveState'

/* Live-backend versions of the auth screens' actions. Each returns an error message or null. */

const api = () => import('@/lib/api')

/** Resolves once the signed-in user's profile has streamed into the store (so guarded routes don't bounce). */
export function waitForAccount(ms = 10_000) {
  return new Promise<boolean>((res) => {
    if (useApp.getState().authed) return res(true)
    const t = setTimeout(() => { un(); res(false) }, ms)
    const un = useApp.subscribe((s) => { if (s.authed) { clearTimeout(t); un(); res(true) } })
  })
}

export async function liveSignup(p: { name: string; email: string; phone: string; password: string }, nav: NavigateFunction) {
  const { authApi, errMsg } = await api()
  try {
    await authApi.signUp(p)
    sessionStorage.setItem('bs-verify-email', p.email)
    nav('/verify-email')
    return null
  } catch (e) { return errMsg(e) }
}

export async function liveLogin(email: string, password: string, nav: NavigateFunction, from?: string) {
  const { authApi, errMsg } = await api()
  try {
    const r = await authApi.signIn(email, password)
    if (r === 'mfa') { nav('/2fa', { state: { from } }); return null }
    await waitForAccount()
    toast.success('Signed in', { description: 'Welcome back.' })
    nav(from && from !== '/login' ? from : '/home', { replace: true })
    return null
  } catch (e) { return errMsg(e) }
}

export async function liveGoogle(nav: NavigateFunction) {
  const { authApi, errMsg } = await api()
  try {
    const r = await authApi.google()
    if (r === 'mfa') { nav('/2fa'); return null }
    await waitForAccount()
    toast.success('Signed in with Google')
    nav('/home', { replace: true })
    return null
  } catch (e) {
    if ((e as { code?: string }).code === 'auth/popup-closed-by-user') return null
    return errMsg(e)
  }
}

export async function liveMfa(code: string, nav: NavigateFunction, from?: string) {
  const { authApi, errMsg } = await api()
  if (!authApi.hasPendingMfa()) { nav('/login', { replace: true }); return 'Your sign-in session expired. Log in again.' }
  try {
    await authApi.verifyMfa(code)
    await waitForAccount()
    toast.success('Signed in', { description: 'Welcome back.' })
    nav(from ?? '/home', { replace: true })
    return null
  } catch (e) { return errMsg(e) }
}

export async function liveSendReset(email: string) {
  const { authApi, errMsg } = await api()
  try { await authApi.sendReset(email); return null } catch (e) {
    // Don't reveal whether an account exists.
    if ((e as { code?: string }).code === 'auth/user-not-found') return null
    return errMsg(e)
  }
}

/** The oobCode from a Firebase password-reset link (?mode=resetPassword&oobCode=…). */
export const resetCode = () => new URLSearchParams(location.search).get('oobCode')

export async function liveReset(code: string, password: string, nav: NavigateFunction) {
  const { authApi, errMsg } = await api()
  try {
    await authApi.confirmReset(code, password)
    toast.success('Password updated', { description: 'Log in with your new password.' })
    nav('/login', { replace: true })
    return null
  } catch (e) { return errMsg(e) }
}

/** Email-link verification: polls until the link in the inbox has been opened. */
export function useLiveVerify(onVerified: () => void) {
  const email = useLive((s) => s.email) || sessionStorage.getItem('bs-verify-email') || ''
  const [left, setLeft] = useState(60)
  const [checking, setChecking] = useState(false)
  const done = useRef(false)

  const check = async (manual = false) => {
    if (done.current) return
    if (manual) setChecking(true)
    const { authApi } = await api()
    const ok = await authApi.checkVerified().catch(() => false)
    if (manual) setChecking(false)
    if (ok) { done.current = true; useLive.setState({ emailVerified: true }); toast.success('Email confirmed', { description: 'Welcome to BlackStreet.' }); onVerified() }
    else if (manual) toast('Not verified yet', { description: `Open the link we sent to ${email}, then come back.` })
  }
  useEffect(() => {
    const poll = setInterval(() => void check(), 4000)
    const tick = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    const onFocus = () => void check()
    window.addEventListener('focus', onFocus)
    return () => { clearInterval(poll); clearInterval(tick); window.removeEventListener('focus', onFocus) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const resend = async () => {
    const { authApi, errMsg } = await api()
    try { await authApi.resendVerification(); setLeft(60); toast('Link sent again', { description: `Check ${email}.` }) } catch (e) { toast.error(errMsg(e)) }
  }
  return { email, left, checking, check: () => check(true), resend }
}

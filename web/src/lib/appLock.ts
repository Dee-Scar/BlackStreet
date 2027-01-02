import { useEffect } from 'react'
import { create } from 'zustand'
import { auth } from './firebase'
import { bioAvailable, bioName, registerPasskey, verifyPasskey } from './biometric'

/*
 * App-wide Face ID / fingerprint lock (Settings → Security → Face ID unlock).
 * The passkey lives on this device only, so the setting is per device: turning it on
 * on your phone doesn't lock your laptop. When on, BlackStreet locks each time it's
 * opened and after a minute in the background.
 */

const KEY = 'bs-app-bio:'
const RELOCK_MS = 60_000

type S = { credId: string | null; unlocked: boolean }
export const useAppLock = create<S>(() => ({ credId: null, unlocked: false }))

const keyFor = (uid: string) => KEY + uid

let firstAuth = true
/** Called on every sign-in change. A restored session (opening the app) starts locked; a fresh sign-in doesn't. */
export function resetAppLock(uid: string | null) {
  const credId = uid ? localStorage.getItem(keyFor(uid)) : null
  useAppLock.setState({ credId, unlocked: !firstAuth || !credId })
  firstAuth = false
}

export { bioAvailable, bioName }

export async function enableAppLock() {
  const u = auth.currentUser
  if (!u) throw new Error('Sign in first.')
  if (!(await bioAvailable())) throw new Error(`This device doesn’t support face or fingerprint unlock in the browser.`)
  const id = await registerPasskey({ rpName: 'BlackStreet', userId: u.uid, userName: u.email ?? u.uid, displayName: u.displayName ?? 'BlackStreet' })
  // make sure it actually works before relying on it
  await verifyPasskey([id])
  localStorage.setItem(keyFor(u.uid), id)
  useAppLock.setState({ credId: id, unlocked: true })
}

export function disableAppLock() {
  const u = auth.currentUser
  if (u) localStorage.removeItem(keyFor(u.uid))
  useAppLock.setState({ credId: null, unlocked: true })
}

export async function unlockApp() {
  const id = useAppLock.getState().credId
  if (!id) return useAppLock.setState({ unlocked: true })
  await verifyPasskey([id])
  useAppLock.setState({ unlocked: true })
}

/** Relocks after the app has been in the background for a minute. */
export function useAppRelock() {
  const on = useAppLock((s) => !!s.credId && s.unlocked)
  useEffect(() => {
    if (!on) return
    let hiddenAt = 0
    const vis = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > RELOCK_MS) useAppLock.setState({ unlocked: false })
    }
    document.addEventListener('visibilitychange', vis)
    return () => document.removeEventListener('visibilitychange', vis)
  }, [on])
}

/* ── Biometric release approval: face / fingerprint before escrow is released ── */
const RKEY = 'bs-release-bio:'
export const useReleaseBio = create<{ id: string | null }>(() => ({ id: null }))
export function resetReleaseBio(uid: string | null) { useReleaseBio.setState({ id: uid ? localStorage.getItem(RKEY + uid) : null }) }

export async function enableReleaseBio() {
  const u = auth.currentUser
  if (!u) throw new Error('Sign in first.')
  if (!(await bioAvailable())) throw new Error(`This device doesn’t support face or fingerprint approval in the browser.`)
  // reuse the app-lock passkey on this device if there is one, otherwise make one
  const id = useAppLock.getState().credId ?? await registerPasskey({ rpName: 'BlackStreet', userId: u.uid, userName: u.email ?? u.uid, displayName: u.displayName ?? 'BlackStreet' })
  await verifyPasskey([id])
  localStorage.setItem(RKEY + u.uid, id)
  useReleaseBio.setState({ id })
}

/** Turning it off needs your face / fingerprint too, so someone holding an unlocked phone can't just switch it off. */
export async function disableReleaseBio() {
  const u = auth.currentUser
  const id = useReleaseBio.getState().id
  if (id) await verifyPasskey([id])
  if (u) localStorage.removeItem(RKEY + u.uid)
  useReleaseBio.setState({ id: null })
}

/** Resolves when the release is approved. If the setting is off this passes straight through. */
export async function approveRelease() {
  const id = useReleaseBio.getState().id
  if (id) await verifyPasskey([id])
}

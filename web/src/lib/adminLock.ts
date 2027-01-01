import { useEffect } from 'react'
import { create } from 'zustand'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from 'firebase/auth'
import { auth, db } from './firebase'

/*
 * Admin screen lock: a 6-digit admin PIN plus optional Face ID / fingerprint / Windows Hello
 * (WebAuthn platform authenticator with user verification).
 *
 * This is a device lock for the admin screens, checked in the browser: it stops someone who
 * picks up an unlocked phone or laptop. The data itself is protected by firestore.rules
 * (only admins can read or change it), which this does not replace.
 *
 * Stored in adminLocks/{uid} (readable and writable only by that admin): PIN hash (PBKDF2-SHA256,
 * 150k rounds, random salt) and the ids of the passkeys registered for unlocking.
 */

export type BioCred = { id: string; device: string; addedAt: number }
export type LockDoc = { pinHash: string; salt: string; iter: number; creds: BioCred[]; updatedAt: number }

const AUTO_LOCK_MS = 5 * 60_000
const MAX_TRIES = 5
const COOLDOWN_MS = 5 * 60_000

type S = { loaded: boolean; lock: LockDoc | null; unlocked: boolean; lastActive: number }
export const useAdminLock = create<S>(() => ({ loaded: false, lock: null, unlocked: false, lastActive: 0 }))

const b64u = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0))
const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n))
const ref = () => doc(db, 'adminLocks', auth.currentUser!.uid)

async function hashPin(pin: string, salt: string, iter: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64u(salt), iterations: iter }, key, 256)
  return b64u(bits)
}
/** constant-time-ish compare */
const same = (a: string, b: string) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0

export async function loadLock() {
  const s = await getDoc(ref()).catch(() => null)
  useAdminLock.setState({ loaded: true, lock: (s?.data() as LockDoc | undefined) ?? null })
}

export async function setAdminPin(pin: string) {
  if (!/^\d{6}$/.test(pin)) throw new Error('The admin PIN must be 6 digits.')
  if (/^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin)) throw new Error('Pick a PIN that isn’t a repeated or straight run of digits.')
  const salt = b64u(rand(16))
  const iter = 150_000
  const pinHash = await hashPin(pin, salt, iter)
  const cur = useAdminLock.getState().lock
  const next: LockDoc = { pinHash, salt, iter, creds: cur?.creds ?? [], updatedAt: Date.now() }
  await setDoc(ref(), next)
  useAdminLock.setState({ lock: next })
  resetTries()
}

/* ── wrong-PIN cooldown (per device) ── */
const TRIES_KEY = 'bs-admin-pin-tries'
const tries = () => { try { return JSON.parse(localStorage.getItem(TRIES_KEY) || '{"n":0,"until":0}') as { n: number; until: number } } catch { return { n: 0, until: 0 } } }
const resetTries = () => localStorage.removeItem(TRIES_KEY)
export const cooldownLeft = () => Math.max(0, tries().until - Date.now())

export async function unlockWithPin(pin: string): Promise<{ ok: boolean; left: number }> {
  const lock = useAdminLock.getState().lock
  if (!lock) return { ok: false, left: MAX_TRIES }
  if (cooldownLeft()) return { ok: false, left: 0 }
  const ok = same(await hashPin(pin, lock.salt, lock.iter), lock.pinHash)
  if (ok) { resetTries(); unlock(); return { ok: true, left: MAX_TRIES } }
  const t = tries(); const n = t.n + 1
  localStorage.setItem(TRIES_KEY, JSON.stringify(n >= MAX_TRIES ? { n: 0, until: Date.now() + COOLDOWN_MS } : { n, until: 0 }))
  return { ok: false, left: n >= MAX_TRIES ? 0 : MAX_TRIES - n }
}

/* ── biometrics (WebAuthn platform authenticator) ── */
export async function bioAvailable() {
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable() } catch { return false }
}
export function bioName() {
  const ua = navigator.userAgent
  if (/iPhone|iPad/.test(ua)) return 'Face ID'
  if (/Macintosh/.test(ua)) return 'Touch ID'
  if (/Windows/.test(ua)) return 'Windows Hello'
  if (/Android/.test(ua)) return 'fingerprint or face unlock'
  return 'biometrics'
}
const device = () => {
  const ua = navigator.userAgent
  return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows PC' : 'This device'
}
const LOCAL_CRED = 'bs-admin-bio'
export const localCredId = () => localStorage.getItem(LOCAL_CRED + ':' + (auth.currentUser?.uid ?? ''))

export async function enrollBio() {
  const u = auth.currentUser!
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: rand(32),
      rp: { name: 'BlackStreet Admin', id: location.hostname },
      user: { id: new TextEncoder().encode(u.uid), name: u.email ?? u.uid, displayName: 'BlackStreet admin' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
      attestation: 'none',
    },
  }) as PublicKeyCredential | null
  if (!cred) throw new Error('Set-up was cancelled.')
  const id = b64u(cred.rawId)
  const lock = useAdminLock.getState().lock!
  const creds = [...lock.creds.filter((c) => c.id !== id), { id, device: device(), addedAt: Date.now() }].slice(-10)
  await updateDoc(ref(), { creds, updatedAt: Date.now() })
  localStorage.setItem(LOCAL_CRED + ':' + u.uid, id)
  useAdminLock.setState({ lock: { ...lock, creds } })
}

export async function removeBio(id: string) {
  const lock = useAdminLock.getState().lock!
  const creds = lock.creds.filter((c) => c.id !== id)
  await updateDoc(ref(), { creds, updatedAt: Date.now() })
  if (localCredId() === id) localStorage.removeItem(LOCAL_CRED + ':' + auth.currentUser!.uid)
  useAdminLock.setState({ lock: { ...lock, creds } })
}

export async function unlockWithBio() {
  const lock = useAdminLock.getState().lock
  const mine = localCredId()
  const ids = lock?.creds.map((c) => c.id) ?? []
  if (!lock || !ids.length) throw new Error('Face or fingerprint unlock isn’t set up on this device.')
  const a = await navigator.credentials.get({
    publicKey: {
      challenge: rand(32), rpId: location.hostname, userVerification: 'required', timeout: 60_000,
      allowCredentials: (mine && ids.includes(mine) ? [mine] : ids).map((id) => ({ type: 'public-key' as const, id: unb64u(id), transports: ['internal' as AuthenticatorTransport] })),
    },
  }) as PublicKeyCredential | null
  if (!a) throw new Error('Cancelled.')
  const res = a.response as AuthenticatorAssertionResponse
  const flags = new Uint8Array(res.authenticatorData)[32] ?? 0
  if (!ids.includes(b64u(a.rawId)) || !(flags & 0x04)) throw new Error('Your device didn’t confirm it was you.')
  unlock()
}

/* ── forgot PIN: prove it's you again with your sign-in ── */
export async function reauth(password?: string) {
  const u = auth.currentUser!
  if (u.providerData.some((p) => p.providerId === 'password')) {
    if (!password) throw new Error('Enter your account password.')
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email!, password))
  } else {
    await reauthenticateWithPopup(u, new GoogleAuthProvider())
  }
}
export const usesPassword = () => !!auth.currentUser?.providerData.some((p) => p.providerId === 'password')

/* ── session ── */
export function unlock() { useAdminLock.setState({ unlocked: true, lastActive: Date.now() }) }
export function lockNow() { useAdminLock.setState({ unlocked: false }) }

/** Locks after 5 minutes without activity, or 1 minute after the tab is hidden. */
export function useAutoLock() {
  const unlocked = useAdminLock((s) => s.unlocked)
  useEffect(() => {
    if (!unlocked) return
    const bump = () => useAdminLock.setState({ lastActive: Date.now() })
    let hiddenAt = 0
    const vis = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > 60_000) lockNow()
    }
    const t = setInterval(() => { if (Date.now() - useAdminLock.getState().lastActive > AUTO_LOCK_MS) lockNow() }, 10_000)
    const ev = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    ev.forEach((e) => window.addEventListener(e, bump, { passive: true }))
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); ev.forEach((e) => window.removeEventListener(e, bump)); document.removeEventListener('visibilitychange', vis) }
  }, [unlocked])
}

import { create } from 'zustand'
import { deleteDoc, doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore'
import { auth, db } from './firebase'
import { b64u, rand } from './biometric'
import { hashPin, same } from './adminLock'

/*
 * Withdrawal passcode (Settings → Security → Withdrawal passcode): a 6-digit code asked for on
 * every payout, on top of the 4-digit transaction PIN. Stored as a salted PBKDF2 hash in
 * payoutLocks/{uid}, which only the member can read or change (firestore.rules).
 */

type Lock = { pinHash: string; salt: string; iter: number; updatedAt: number }
export const usePayoutLock = create<{ loaded: boolean; lock: Lock | null }>(() => ({ loaded: false, lock: null }))

const ref = () => doc(db, 'payoutLocks', auth.currentUser!.uid)

let off: Unsubscribe | null = null
export function watchPayoutLock(uid: string | null) {
  off?.(); off = null
  usePayoutLock.setState({ loaded: false, lock: null })
  if (!uid) return
  off = onSnapshot(doc(db, 'payoutLocks', uid), (s) => usePayoutLock.setState({ loaded: true, lock: (s.data() as Lock | undefined) ?? null }), () => usePayoutLock.setState({ loaded: true }))
}

export const weakCode = (c: string) => c.length === 6 && (/^(\d)\1{5}$/.test(c) || '0123456789'.includes(c) || '9876543210'.includes(c))

export async function setPayoutCode(code: string) {
  if (!/^\d{6}$/.test(code)) throw new Error('The passcode must be 6 digits.')
  if (weakCode(code)) throw new Error('Pick a passcode that isn’t a repeated or straight run of digits.')
  const salt = b64u(rand(16)), iter = 150_000
  const next: Lock = { pinHash: await hashPin(code, salt, iter), salt, iter, updatedAt: Date.now() }
  await setDoc(ref(), next)
  usePayoutLock.setState({ lock: next })
  resetTries()
}

export async function removePayoutCode() {
  await deleteDoc(ref())
  usePayoutLock.setState({ lock: null })
  resetTries()
}

/* wrong-code cooldown: 5 tries, then 5 minutes (per device) */
const MAX = 5, COOL = 5 * 60_000, KEY = 'bs-payout-tries'
const tries = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{"n":0,"until":0}') as { n: number; until: number } } catch { return { n: 0, until: 0 } } }
const resetTries = () => localStorage.removeItem(KEY)
export const payoutCooldown = () => Math.max(0, tries().until - Date.now())

/** Checks the code. Throws a readable error if it's wrong or the device is cooling down. */
export async function checkPayoutCode(code: string) {
  const lock = usePayoutLock.getState().lock
  if (!lock) return
  const wait = payoutCooldown()
  if (wait) throw new Error(`Too many wrong passcodes. Try again in ${Math.ceil(wait / 60_000)} min.`)
  if (same(await hashPin(code, lock.salt, lock.iter), lock.pinHash)) { resetTries(); return }
  const n = tries().n + 1
  localStorage.setItem(KEY, JSON.stringify(n >= MAX ? { n: 0, until: Date.now() + COOL } : { n, until: 0 }))
  throw new Error(n >= MAX ? 'Too many wrong passcodes. Try again in 5 min.' : `Wrong withdrawal passcode. ${MAX - n} tr${MAX - n === 1 ? 'y' : 'ies'} left.`)
}

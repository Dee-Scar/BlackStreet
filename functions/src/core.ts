import { initializeApp } from 'firebase-admin/app'
import { getFirestore, type Transaction, type DocumentReference } from 'firebase-admin/firestore'
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https'
import { defineSecret, defineString } from 'firebase-functions/params'
import { randomInt } from 'node:crypto'

initializeApp()
export const db = getFirestore()

/** True while running in the local Firebase emulator. Providers with no key fall back to a local sandbox there only. */
export const EMULATED = process.env.FUNCTIONS_EMULATOR === 'true'

/* ───────────── Provider configuration ─────────────
   Set real values with:  firebase functions:secrets:set PAYSTACK_SECRET_KEY   (etc.)
   Test keys (sk_test_…, sandbox) work end to end without moving real money. */
export const PAYSTACK_SECRET_KEY = defineSecret('PAYSTACK_SECRET_KEY')
export const VTPASS_API_KEY = defineSecret('VTPASS_API_KEY')
export const VTPASS_SECRET_KEY = defineSecret('VTPASS_SECRET_KEY')
export const VTPASS_PUBLIC_KEY = defineSecret('VTPASS_PUBLIC_KEY')
export const DOJAH_APP_ID = defineSecret('DOJAH_APP_ID')
export const DOJAH_SECRET_KEY = defineSecret('DOJAH_SECRET_KEY')
/** "sandbox" or "live" */
export const VTPASS_ENV = defineString('VTPASS_ENV', { default: 'sandbox' })
export const DOJAH_ENV = defineString('DOJAH_ENV', { default: 'sandbox' })

/** Returns the secret, '' when unset. In production an unset key is a hard error. */
export function key(s: { value(): string }, name: string): string {
  let v = ''
  try { v = (s.value() || '').trim() } catch { v = '' }
  if (!v && !EMULATED) throw new HttpsError('failed-precondition', `${name} is not configured on the server yet.`)
  return v
}

/* ───────────── Types ───────────── */

export type Wallet = { available: number; reserved: number; pending: number; usdt: number; usdtReserved: number }
export const EMPTY_WALLET: Wallet = { available: 0, reserved: 0, pending: 0, usdt: 0, usdtReserved: 0 }

export type TxStatus = 'completed' | 'processing' | 'failed' | 'cancelled' | 'refunded'
export type Txn = { id: string; kind: string; title: string; sub: string; amount: number; meta?: string; status: TxStatus; at: number }
export type Note = { kind: 'success' | 'info' | 'warn' | 'message' | 'community' | 'escrow' | 'agent' | 'security'; title: string; body: string; to?: string }

export type Profile = { name: string; first: string; handle: string; email: string; phone: string; tier: 1 | 2 | 3; kyc: 'none' | 'review' | 'approved'; pinSet: boolean }

/* ───────────── Helpers ───────────── */

export function uidOf(req: CallableRequest): string {
  if (!req.auth) throw new HttpsError('unauthenticated', 'Please sign in first.')
  return req.auth.uid
}
export function requireVerified(req: CallableRequest) {
  if (!req.auth?.token.email_verified) throw new HttpsError('failed-precondition', 'Verify your email address first.')
}

export const r2 = (n: number) => Math.round(n * 100) / 100
export const naira = (n: number) => '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

export function amountOf(v: unknown, min = 1): number {
  const n = typeof v === 'number' ? v : Number(v)
  if (!Number.isFinite(n) || n < min) throw new HttpsError('invalid-argument', `Enter an amount of at least ${naira(min)}.`)
  return r2(n)
}
export function str(v: unknown, name: string, max = 120): string {
  if (typeof v !== 'string' || !v.trim()) throw new HttpsError('invalid-argument', `${name} is required.`)
  if (v.length > max) throw new HttpsError('invalid-argument', `${name} is too long.`)
  return v.trim()
}

/** Per-transaction ceiling by verification tier. */
export const TIER_MAX: Record<number, number> = { 1: 200_000, 2: 5_000_000, 3: 50_000_000 }

export function makeRef(prefix: string) {
  const d = () => String(randomInt(0, 10_000)).padStart(4, '0')
  return `BS-${prefix}-${d()}-${d()}`
}

export const walletRef = (uid: string) => db.doc(`wallets/${uid}`) as DocumentReference<Wallet>
export const userRef = (uid: string) => db.doc(`users/${uid}`)

export async function getProfile(uid: string, t?: Transaction): Promise<Profile> {
  const snap = t ? await t.get(userRef(uid)) : await userRef(uid).get()
  if (!snap.exists) throw new HttpsError('failed-precondition', 'Finish creating your account first.')
  return snap.data() as Profile
}

/** Adds the deltas to a wallet that was already read in this transaction. Throws if a spendable balance would go negative. */
export function applyDelta(t: Transaction, uid: string, w: Wallet, delta: Partial<Wallet>) {
  const next = { ...EMPTY_WALLET, ...w }
  for (const [k, v] of Object.entries(delta) as [keyof Wallet, number][]) next[k] = r2((next[k] ?? 0) + v)
  if (next.available < 0) throw new HttpsError('failed-precondition', 'Insufficient wallet balance.')
  if (next.usdt < 0) throw new HttpsError('failed-precondition', 'Insufficient USDT balance.')
  for (const k of ['reserved', 'pending', 'usdtReserved'] as const) next[k] = Math.max(0, next[k])
  t.set(walletRef(uid), next)
  return next
}

export async function readWallet(t: Transaction, uid: string): Promise<Wallet> {
  const s = await t.get(walletRef(uid))
  return { ...EMPTY_WALLET, ...(s.data() ?? {}) }
}

export function putTxn(t: Transaction, uid: string, tx: Omit<Txn, 'at'> & { at?: number }) {
  t.set(db.doc(`users/${uid}/txns/${tx.id}`), { at: Date.now(), ...tx }, { merge: true })
}
export function patchTxn(t: Transaction, uid: string, id: string, p: Partial<Txn>) {
  t.set(db.doc(`users/${uid}/txns/${id}`), p, { merge: true })
}
export function putNote(t: Transaction, uid: string, n: Note) {
  t.set(db.collection(`users/${uid}/notifications`).doc(), { ...n, at: Date.now(), read: false })
}
export async function note(uid: string, n: Note) {
  await db.collection(`users/${uid}/notifications`).add({ ...n, at: Date.now(), read: false })
}

/** JSON fetch with a timeout and readable errors. */
export async function call<T>(url: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<{ ok: boolean; status: number; body: T }> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), init.timeoutMs ?? 30_000)
  try {
    const res = await fetch(url, { ...init, signal: ctl.signal })
    const text = await res.text()
    let body: unknown = text
    try { body = JSON.parse(text) } catch { /* non-JSON body */ }
    return { ok: res.ok, status: res.status, body: body as T }
  } catch (e) {
    throw new HttpsError('unavailable', `Payment provider did not respond (${(e as Error).name === 'AbortError' ? 'timeout' : 'network error'}). Try again.`)
  } finally {
    clearTimeout(timer)
  }
}

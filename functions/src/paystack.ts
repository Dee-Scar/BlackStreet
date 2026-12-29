import { createHmac, timingSafeEqual } from 'node:crypto'
import { HttpsError } from 'firebase-functions/v2/https'
import { call, EMULATED, key, PAYSTACK_SECRET_KEY } from './core'

/*
 * Paystack (https://paystack.com/docs/api). One secret key covers card / bank /
 * transfer deposits and payouts. A test key (sk_test_…) behaves exactly like live
 * without moving money. With no key in the local emulator we return canned
 * sandbox answers so the whole flow can still be exercised offline.
 */

const BASE = 'https://api.paystack.co'
type PS<T> = { status: boolean; message: string; data: T }

function sk() { return key(PAYSTACK_SECRET_KEY, 'Paystack secret key') }
export const paystackMock = () => EMULATED && !sk()

async function ps<T>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await call<PS<T>>(BASE + path, { ...init, headers: { Authorization: `Bearer ${sk()}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } })
  if (!r.ok || !r.body?.status) throw new HttpsError(r.status === 400 || r.status === 422 ? 'invalid-argument' : 'unavailable', (r.body as PS<T>)?.message || `Paystack error ${r.status}`)
  return r.body.data
}

export async function initialize(p: { email: string; amountKobo: number; reference: string; callbackUrl: string; uid: string }) {
  if (paystackMock()) return { authorization_url: `${p.callbackUrl}${p.callbackUrl.includes('?') ? '&' : '?'}reference=${p.reference}&sandbox=1`, reference: p.reference }
  return ps<{ authorization_url: string; reference: string }>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({ email: p.email, amount: p.amountKobo, reference: p.reference, callback_url: p.callbackUrl, currency: 'NGN', metadata: { uid: p.uid }, channels: ['card', 'bank', 'bank_transfer', 'ussd'] }),
  })
}

export type Verified = { status: string; amount: number; reference: string; channel: string; paid_at?: string; authorization?: { bank?: string; last4?: string } }
export async function verify(reference: string, expectKobo: number): Promise<Verified> {
  if (paystackMock()) return { status: 'success', amount: expectKobo, reference, channel: 'sandbox' }
  return ps<Verified>(`/transaction/verify/${encodeURIComponent(reference)}`)
}

let bankCache: { at: number; banks: { name: string; code: string }[] } | null = null
export async function banks() {
  if (paystackMock()) return MOCK_BANKS
  if (bankCache && Date.now() - bankCache.at < 6 * 3600_000) return bankCache.banks
  const list = await ps<{ name: string; code: string; active: boolean }[]>('/bank?country=nigeria&perPage=100&currency=NGN')
  bankCache = { at: Date.now(), banks: list.filter((b) => b.active).map((b) => ({ name: b.name, code: b.code })) }
  return bankCache.banks
}

export async function resolveAccount(accountNumber: string, bankCode: string, fallbackName: string) {
  if (paystackMock()) return { account_name: fallbackName.toUpperCase(), account_number: accountNumber }
  return ps<{ account_name: string; account_number: string }>(`/bank/resolve?account_number=${accountNumber}&bank_code=${bankCode}`)
}

export async function createRecipient(p: { name: string; accountNumber: string; bankCode: string }) {
  if (paystackMock()) return { recipient_code: 'RCP_sandbox_' + p.accountNumber.slice(-4) }
  return ps<{ recipient_code: string }>('/transferrecipient', {
    method: 'POST', body: JSON.stringify({ type: 'nuban', name: p.name, account_number: p.accountNumber, bank_code: p.bankCode, currency: 'NGN' }),
  })
}

export async function transfer(p: { amountKobo: number; recipient: string; reference: string; reason: string }) {
  if (paystackMock()) return { status: 'success', reference: p.reference, transfer_code: 'TRF_sandbox' }
  return ps<{ status: 'success' | 'pending' | 'otp' | 'failed' | 'processing'; reference: string; transfer_code: string }>('/transfer', {
    method: 'POST', body: JSON.stringify({ source: 'balance', amount: p.amountKobo, recipient: p.recipient, reference: p.reference, reason: p.reason, currency: 'NGN' }),
  })
}

/** Paystack signs webhook bodies with HMAC-SHA512 of the raw body using the secret key. */
export function validSignature(raw: Buffer, signature: string | undefined) {
  if (!signature) return false
  const mac = createHmac('sha512', sk()).update(raw).digest('hex')
  const a = Buffer.from(mac), b = Buffer.from(signature)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Paystack transfer fees (NGN): ₦10 up to ₦5k, ₦25 up to ₦50k, ₦50 above. */
export const transferFee = (amount: number) => (amount <= 5000 ? 10 : amount <= 50000 ? 25 : 50)

const MOCK_BANKS = [
  { name: 'Access Bank', code: '044' }, { name: 'First Bank of Nigeria', code: '011' }, { name: 'Guaranty Trust Bank', code: '058' },
  { name: 'Kuda Bank', code: '50211' }, { name: 'Moniepoint MFB', code: '50515' }, { name: 'OPay Digital Services', code: '999992' },
  { name: 'United Bank For Africa', code: '033' }, { name: 'Zenith Bank', code: '057' }, { name: 'Wema Bank', code: '035' },
]

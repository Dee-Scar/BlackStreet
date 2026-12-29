import { HttpsError } from 'firebase-functions/v2/https'
import { call, EMULATED, key, VTPASS_API_KEY, VTPASS_ENV, VTPASS_PUBLIC_KEY, VTPASS_SECRET_KEY } from './core'

/*
 * VTpass (https://www.vtpass.com/documentation). Airtime, data, electricity,
 * cable TV, internet and exam PINs. Sandbox: https://sandbox.vtpass.com.
 */

const base = () => (VTPASS_ENV.value() === 'live' ? 'https://vtpass.com/api' : 'https://sandbox.vtpass.com/api')
const creds = () => ({ api: key(VTPASS_API_KEY, 'VTpass API key'), secret: key(VTPASS_SECRET_KEY, 'VTpass secret key'), pub: key(VTPASS_PUBLIC_KEY, 'VTpass public key') })
export const vtMock = () => EMULATED && !creds().api

type VTResp = {
  code: string
  response_description?: string
  content?: { transactions?: { status: string; transactionId?: string; product_name?: string }; Customer_Name?: string; error?: string; varations?: Variation[]; variations?: Variation[]; WrongBillersCode?: boolean }
  purchased_code?: string
  token?: string
  mainToken?: string
  Token?: string
  units?: string
  mainTokenUnits?: string | number
  amount?: number | string
}
export type Variation = { variation_code: string; name: string; variation_amount: string; fixedPrice: string }

async function post(path: string, body: object) {
  const c = creds()
  const r = await call<VTResp>(base() + path, { method: 'POST', headers: { 'api-key': c.api, 'secret-key': c.secret, 'Content-Type': 'application/json' }, body: JSON.stringify(body), timeoutMs: 60_000 })
  if (typeof r.body !== 'object') throw new HttpsError('unavailable', `VTpass error ${r.status}`)
  return r.body
}
async function get(path: string) {
  const c = creds()
  const r = await call<VTResp>(base() + path, { headers: { 'api-key': c.api, 'public-key': c.pub } })
  if (typeof r.body !== 'object') throw new HttpsError('unavailable', `VTpass error ${r.status}`)
  return r.body
}

/* ───────────── Service mapping (app names → VTpass serviceIDs) ───────────── */

const AIRTIME: Record<string, string> = { mtn: 'mtn', airtel: 'airtel', glo: 'glo', '9mobile': 'etisalat' }
const DISCOS: [RegExp, string][] = [
  [/ikeja/i, 'ikeja-electric'], [/eko/i, 'eko-electric'], [/abuja/i, 'abuja-electric'], [/ibadan/i, 'ibadan-electric'],
  [/port\s*harcourt/i, 'portharcourt-electric'], [/enugu/i, 'enugu-electric'], [/kano/i, 'kano-electric'], [/jos/i, 'jos-electric'],
  [/kaduna/i, 'kaduna-electric'], [/benin/i, 'benin-electric'], [/aba/i, 'aba-electric'], [/yola/i, 'yola-electric'],
]
const CABLE: Record<string, string> = { dstv: 'dstv', gotv: 'gotv', startimes: 'startimes', showmax: 'showmax' }
const OTHER: Record<string, string> = { smile: 'smile-direct', spectranet: 'spectranet', 'waec pin': 'waec' }

export type BillCat = 'airtime' | 'data' | 'electricity' | 'cable' | 'internet' | 'betting' | 'education' | 'water'

export function serviceFor(cat: BillCat, provider: string): string {
  const p = provider.toLowerCase().trim()
  let id: string | undefined
  if (cat === 'airtime') id = AIRTIME[p]
  else if (cat === 'data') id = AIRTIME[p] && `${AIRTIME[p]}-data`
  else if (cat === 'electricity') id = DISCOS.find(([re]) => re.test(provider))?.[1]
  else if (cat === 'cable') id = CABLE[p]
  else if (cat === 'internet' || cat === 'education') id = OTHER[p]
  if (!id) throw new HttpsError('unimplemented', `${provider} payments aren't available yet.`)
  return id
}

/** VTpass wants request_id to start with the Lagos date-time: YYYYMMDDHHmm + unique suffix. */
export function requestId(suffix: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date()).map((x) => [x.type, x.value]))
  return `${parts.year}${parts.month}${parts.day}${parts.hour === '24' ? '00' : parts.hour}${parts.minute}${suffix.replace(/[^A-Za-z0-9]/g, '')}`
}

export async function variations(serviceID: string): Promise<Variation[]> {
  if (vtMock()) return MOCK_VARIATIONS[serviceID] ?? []
  const r = await get(`/service-variations?serviceID=${encodeURIComponent(serviceID)}`)
  return r.content?.variations ?? r.content?.varations ?? []
}

/** Pick the VTpass variation that matches an app plan label like "DSTV Compact" or "10GB · 30 days". */
export async function matchVariation(serviceID: string, plan: string, amount: number) {
  const list = await variations(serviceID)
  if (!list.length) throw new HttpsError('unavailable', 'Plans are unavailable right now. Try again shortly.')
  const exact = list.find((v) => v.variation_code === plan)
  if (exact) return exact
  const words = plan.toLowerCase().replace(/[·]/g, ' ').split(/\s+/).filter((w) => w.length > 1)
  const scored = list.map((v) => {
    const n = v.name.toLowerCase()
    const hits = words.filter((w) => n.includes(w)).length
    return { v, hits, diff: Math.abs(Number(v.variation_amount) - amount) }
  }).filter((x) => x.hits > 0).sort((a, b) => b.hits - a.hits || a.diff - b.diff)
  if (!scored[0]) throw new HttpsError('not-found', `We couldn't find the "${plan}" plan.`)
  return scored[0].v
}

export async function verifyCustomer(serviceID: string, billersCode: string, type?: string): Promise<string> {
  if (vtMock()) return billersCode.replace(/\D/g, '').length >= 8 ? 'SANDBOX CUSTOMER' : ''
  const r = await post('/merchant-verify', { billersCode, serviceID, ...(type ? { type } : {}) })
  if (r.code !== '000' || r.content?.error || r.content?.WrongBillersCode) return ''
  return (r.content?.Customer_Name ?? '').trim()
}

export type PayResult = { status: 'delivered' | 'pending' | 'failed'; token?: string; units?: string; message?: string; providerRef?: string }

export async function pay(body: { request_id: string; serviceID: string; billersCode: string; variation_code?: string; amount: number; phone: string; subscription_type?: string; quantity?: number }): Promise<PayResult> {
  if (vtMock()) {
    const token = body.serviceID.endsWith('electric') && body.variation_code === 'prepaid' ? Array.from({ length: 5 }, () => String(Math.floor(Math.random() * 10_000)).padStart(4, '0')).join(' ') : undefined
    return { status: 'delivered', token, units: token ? `${(body.amount / 209.5).toFixed(1)} kWh` : undefined, providerRef: 'SANDBOX-' + body.request_id.slice(-6) }
  }
  const r = await post('/pay', body)
  return toResult(r)
}

export async function requery(request_id: string): Promise<PayResult> {
  if (vtMock()) return { status: 'delivered' }
  return toResult(await post('/requery', { request_id }))
}

function toResult(r: VTResp): PayResult {
  const st = (r.content?.transactions?.status ?? '').toLowerCase()
  const raw = r.purchased_code || r.token || r.mainToken || r.Token
  const token = raw ? String(raw).replace(/^token\s*:\s*/i, '').trim() : undefined
  const units = r.units ?? (r.mainTokenUnits ? `${r.mainTokenUnits} kWh` : undefined)
  const providerRef = r.content?.transactions?.transactionId
  if (r.code === '000' && st === 'delivered') return { status: 'delivered', token, units, providerRef }
  if (r.code === '099' || st === 'pending' || st === 'initiated') return { status: 'pending', providerRef }
  return { status: 'failed', message: r.response_description || r.content?.error || 'The biller rejected this payment.', providerRef }
}

const MOCK_VARIATIONS: Record<string, Variation[]> = {
  dstv: [
    { variation_code: 'dstv-compact', name: 'DStv Compact N19,000', variation_amount: '19000.00', fixedPrice: 'Yes' },
    { variation_code: 'dstv-compact-plus', name: 'DStv Compact Plus N30,000', variation_amount: '30000.00', fixedPrice: 'Yes' },
    { variation_code: 'dstv-premium', name: 'DStv Premium N44,500', variation_amount: '44500.00', fixedPrice: 'Yes' },
  ],
  gotv: [
    { variation_code: 'gotv-smallie', name: 'GOtv Smallie N1,900', variation_amount: '1900.00', fixedPrice: 'Yes' },
    { variation_code: 'gotv-jolli', name: 'GOtv Jolli N5,800', variation_amount: '5800.00', fixedPrice: 'Yes' },
    { variation_code: 'gotv-supa-plus', name: 'GOtv Supa+ N15,700', variation_amount: '15700.00', fixedPrice: 'Yes' },
  ],
  startimes: [
    { variation_code: 'nova', name: 'Nova N2,100', variation_amount: '2100.00', fixedPrice: 'Yes' },
    { variation_code: 'smart', name: 'Smart N4,700', variation_amount: '4700.00', fixedPrice: 'Yes' },
    { variation_code: 'super', name: 'Super N9,500', variation_amount: '9500.00', fixedPrice: 'Yes' },
  ],
  'mtn-data': [
    { variation_code: 'mtn-1gb', name: '1GB 1 day', variation_amount: '500.00', fixedPrice: 'Yes' },
    { variation_code: 'mtn-2-5gb', name: '2.5GB 2 days', variation_amount: '1000.00', fixedPrice: 'Yes' },
    { variation_code: 'mtn-10gb', name: '10GB 30 days', variation_amount: '4500.00', fixedPrice: 'Yes' },
    { variation_code: 'mtn-25gb', name: '25GB 30 days', variation_amount: '9000.00', fixedPrice: 'Yes' },
  ],
}
for (const n of ['airtel', 'glo', 'etisalat']) MOCK_VARIATIONS[`${n}-data`] = MOCK_VARIATIONS['mtn-data']!.map((v) => ({ ...v, variation_code: v.variation_code.replace('mtn', n) }))

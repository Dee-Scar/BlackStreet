import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeRef } from '@/lib/utils'
import { useApp } from '@/store/app'
import { LIVE } from '@/lib/env'

/* ------------------------------------------------------------------
   Bills & gift cards (BS.pen M41 / M42). All money is simulated:
   payments debit the NGN wallet in the main store and add a transaction.
   ------------------------------------------------------------------ */

export type BillCat = 'airtime' | 'data' | 'electricity' | 'cable' | 'internet' | 'betting' | 'education' | 'water'

export type BillDraft = {
  cat: BillCat
  provider: string // e.g. "Ikeja Electric", "MTN", "DSTV"
  plan?: string // "Prepaid", "DSTV Compact", "Airtime", "Data · 10GB"
  account: string // meter / phone / smartcard / customer id
  holder?: string // name returned by lookup
  amount: number
  fee: number
  units?: string // "94.2 kWh"
}

export type BillReceipt = BillDraft & { id: string; at: number; token?: string; status?: 'completed' | 'processing' | 'failed' }

export type Beneficiary = { id: string; cat: BillCat; provider: string; plan?: string; account: string; label: string; amount: number; note: string }

export type GiftOrderStatus = 'verifying' | 'paid' | 'rejected'
export type GiftOrder = {
  id: string
  brand: string
  country: string
  form: 'E-code' | 'Physical'
  usd: number
  rate: number
  ngn: number
  status: GiftOrderStatus
  createdAt: number
  paidAt?: number
}
export type GiftPurchase = { id: string; brand: string; usd: number; qty: number; ngn: number; codes: string[]; at: number }
export type Redemption = { code: string; amount: number; at: number }

type S = {
  draft: BillDraft | null
  receipts: BillReceipt[]
  beneficiaries: Beneficiary[]
  giftOrders: GiftOrder[]
  purchases: GiftPurchase[]
  redemptions: Redemption[]
  setDraft: (d: BillDraft) => void
  payBill: () => BillReceipt | null
  /** Live backend: debits the wallet on the server and pays the biller. Throws a readable Error on failure. */
  payBillLive: (pin?: string, phone?: string) => Promise<BillReceipt>
  saveBeneficiary: (r: BillReceipt) => boolean
  removeBeneficiary: (id: string) => void
  buyGift: (p: { brand: string; usd: number; qty: number; rate: number }) => GiftPurchase
  sellGift: (p: Omit<GiftOrder, 'id' | 'status' | 'createdAt' | 'ngn'>) => GiftOrder
  settleGift: (id: string) => void
  cancelGift: (id: string) => void
  redeem: (code: string, amount: number) => void
}

const H = 3_600_000
const D = 24 * H
const now = Date.now()
const digits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('')

export const useServices = create<S>()(
  persist(
    (set, get) => ({
      draft: null,
      receipts: [],
      beneficiaries: LIVE ? [] : [
        { id: 'b1', cat: 'electricity', provider: 'Ikeja Electric', plan: 'Prepaid', account: '4512 8899 01', label: 'Ikeja Electric · 4512 8899', amount: 18000, note: 'Last paid 2 Dec' },
        { id: 'b2', cat: 'cable', provider: 'DSTV', plan: 'DSTV Compact', account: '7023 4418 92', label: 'DSTV Compact · 7023 4418', amount: 19000, note: 'Renews 18 Dec' },
      ],
      giftOrders: [],
      purchases: [],
      redemptions: LIVE ? [] : [
        { code: 'BSTR-9920-6KQ1-4417', amount: 10000, at: now - 2 * D },
        { code: 'BSTR-2214-8HZ3-8890', amount: 5000, at: now - 16 * D },
      ],

      setDraft: (draft) => set({ draft }),

      payBill: () => {
        const d = get().draft
        if (!d) return null
        const total = d.amount + d.fee
        const r: BillReceipt = { ...d, id: makeRef('BILL'), at: Date.now(), token: d.cat === 'electricity' && d.plan !== 'Postpaid' ? Array.from({ length: 5 }, () => digits(4)).join(' ') : undefined }
        useApp.getState().adjustWallet(
          { available: -total },
          { id: r.id, kind: 'bill', title: billTitle(r), sub: `${d.provider}${d.plan ? ' · ' + d.plan : ''}`, amount: -total, meta: d.account, status: 'completed' },
          { kind: 'success', title: `${CAT_LABEL[d.cat]} paid`, body: `₦${d.amount.toLocaleString()} to ${d.provider}.`, to: `/bills/receipt/${r.id}` },
        )
        set((s) => ({ receipts: [r, ...s.receipts], draft: null }))
        return r
      },

      payBillLive: async (pin, phone) => {
        const d = get().draft
        if (!d) throw new Error('Nothing to pay — start again.')
        const { billsApi, errMsg } = await import('@/lib/api')
        try {
          const r = await billsApi.pay({ cat: d.cat, provider: d.provider, plan: d.plan, account: d.account.replace(/\s/g, ''), amount: d.amount, phone, pin })
          if (r.status === 'failed') throw new Error(r.message || 'The biller rejected this payment. Your wallet was refunded.')
          const rec: BillReceipt = { ...d, id: r.id, at: Date.now(), amount: r.amount, fee: r.fee, token: r.token ?? undefined, units: r.units ?? d.units, status: r.status }
          set((s) => ({ receipts: [rec, ...s.receipts.filter((x) => x.id !== rec.id)], draft: null }))
          return rec
        } catch (e) {
          throw new Error(e instanceof Error && !(e as { code?: string }).code ? e.message : errMsg(e))
        }
      },

      saveBeneficiary: (r) => {
        if (get().beneficiaries.some((b) => b.account === r.account && b.provider === r.provider)) return false
        const b: Beneficiary = { id: makeRef('BEN'), cat: r.cat, provider: r.provider, plan: r.plan, account: r.account, label: `${r.cat === 'cable' && r.plan ? r.plan : r.provider} · ${r.account.slice(0, 9)}`, amount: r.amount, note: 'Saved just now' }
        set((s) => ({ beneficiaries: [b, ...s.beneficiaries] }))
        if (LIVE) void import('@/lib/api').then(({ billsApi }) => { const { id: _id, ...rest } = b; return billsApi.saveBeneficiary(Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined))) })
        return true
      },
      removeBeneficiary: (id) => {
        set((s) => ({ beneficiaries: s.beneficiaries.filter((b) => b.id !== id) }))
        if (LIVE) void import('@/lib/api').then(({ billsApi }) => billsApi.removeBeneficiary(id))
      },

      buyGift: ({ brand, usd, qty, rate }) => {
        const ngn = usd * qty * rate
        const p: GiftPurchase = { id: makeRef('GCB'), brand, usd, qty, ngn, at: Date.now(), codes: Array.from({ length: qty }, () => `${brand.slice(0, 3).toUpperCase()}-${digits(4)}-${digits(4)}-${digits(4)}`) }
        useApp.getState().adjustWallet(
          { available: -ngn },
          { id: p.id, kind: 'giftcard', title: `${brand} gift card`, sub: `$${usd} × ${qty} · digital code`, amount: -ngn, meta: `$${(usd * qty).toFixed(2)}`, status: 'completed' },
        )
        set((s) => ({ purchases: [p, ...s.purchases] }))
        return p
      },

      sellGift: (p) => {
        const o: GiftOrder = { ...p, id: 'GC-' + digits(4), ngn: Math.round(p.usd * p.rate), status: 'verifying', createdAt: Date.now() }
        useApp.getState().adjustWallet(
          { pending: o.ngn },
          { id: o.id, kind: 'giftcard', title: `Gift card sale · ${p.brand}`, sub: `${p.country} · ${p.form} · $${p.usd}`, amount: o.ngn, meta: `$${p.usd.toFixed(2)}`, status: 'processing', orderId: o.id },
        )
        set((s) => ({ giftOrders: [o, ...s.giftOrders] }))
        return o
      },

      settleGift: (id) => {
        const o = get().giftOrders.find((x) => x.id === id)
        if (!o || o.status !== 'verifying') return
        const app = useApp.getState()
        app.adjustWallet({ pending: -o.ngn, available: o.ngn }, undefined, { kind: 'success', title: 'Gift card verified', body: `₦${o.ngn.toLocaleString()} released to your wallet.`, to: `/giftcards/orders/${o.id}` })
        useApp.setState((s) => ({ txns: s.txns.map((t) => (t.id === o.id ? { ...t, status: 'completed' } : t)) }))
        set((s) => ({ giftOrders: s.giftOrders.map((x) => (x.id === id ? { ...x, status: 'paid', paidAt: Date.now() } : x)) }))
      },

      cancelGift: (id) => {
        const o = get().giftOrders.find((x) => x.id === id)
        if (!o || o.status !== 'verifying') return
        useApp.getState().adjustWallet({ pending: -o.ngn }, undefined, { kind: 'info', title: 'Gift card sale cancelled', body: `${o.brand} ${o.usd} — the card was returned to you and the buyer refunded.`, to: `/giftcards/orders/${o.id}` })
        useApp.setState((s) => ({ txns: s.txns.map((t) => (t.id === o.id ? { ...t, status: 'cancelled', amount: 0 } : t)) }))
        set((s) => ({ giftOrders: s.giftOrders.map((x) => (x.id === id ? { ...x, status: 'rejected' } : x)) }))
      },

      redeem: (code, amount) => {
        useApp.getState().adjustWallet(
          { available: amount },
          { id: makeRef('RDM'), kind: 'giftcard', title: 'Voucher redeemed', sub: code, amount, meta: 'BlackStreet voucher', status: 'completed' },
        )
        set((s) => ({ redemptions: [{ code, amount, at: Date.now() }, ...s.redemptions] }))
      },
    }),
    { name: LIVE ? 'blackstreet-services-live' : 'blackstreet-services', partialize: LIVE ? (s) => ({ draft: s.draft, giftOrders: s.giftOrders, purchases: s.purchases }) as unknown as S : (s) => ({ receipts: s.receipts, beneficiaries: s.beneficiaries, giftOrders: s.giftOrders, purchases: s.purchases, redemptions: s.redemptions, draft: s.draft }) },
  ),
)

export const CAT_LABEL: Record<BillCat, string> = { airtime: 'Airtime', data: 'Data', electricity: 'Electricity', cable: 'Cable TV', internet: 'Internet', betting: 'Betting', education: 'Education', water: 'Water' }
export const billTitle = (r: BillDraft) => (r.cat === 'electricity' ? `${r.provider} · ${r.plan ?? 'Prepaid'}` : r.cat === 'cable' ? `${r.plan ?? r.provider}` : `${CAT_LABEL[r.cat]} · ${r.provider}`)

/* ---------------- Catalogue ---------------- */

export const NETWORKS = [
  { id: 'MTN', ini: 'MT', bg: '#FFCC00', fg: '#111' },
  { id: 'Airtel', ini: 'AI', bg: '#E40000', fg: '#fff' },
  { id: 'Glo', ini: 'GL', bg: '#3CB043', fg: '#0b2a0f' },
  { id: '9mobile', ini: '9M', bg: '#006B3F', fg: '#d8f5e6' },
]
export const DATA_PLANS = [
  { id: '1GB', label: '1GB · 1 day', price: 500 },
  { id: '2.5GB', label: '2.5GB · 2 days', price: 1000 },
  { id: '10GB', label: '10GB · 30 days', price: 4500 },
  { id: '25GB', label: '25GB · 30 days', price: 9000 },
]
export const DISCOS = ['Ikeja Electric (IKEDC)', 'Eko Electric (EKEDC)', 'Abuja Electric (AEDC)', 'Ibadan Electric (IBEDC)', 'Port Harcourt Electric (PHED)', 'Enugu Electric (EEDC)']
export const TARIFF = 191 // ₦ per kWh, Band A (simulated)
export const CABLE: Record<string, { name: string; price: number }[]> = {
  DSTV: [{ name: 'DSTV Compact', price: 19000 }, { name: 'DSTV Compact Plus', price: 30000 }, { name: 'DSTV Premium', price: 44500 }],
  GOtv: [{ name: 'GOtv Smallie', price: 1900 }, { name: 'GOtv Jolli', price: 5800 }, { name: 'GOtv Supa+', price: 15700 }],
  Startimes: [{ name: 'Nova', price: 2100 }, { name: 'Smart', price: 4700 }, { name: 'Super', price: 9500 }],
}
export const OTHER: Record<'internet' | 'betting' | 'education' | 'water', { providers: string[]; field: string; presets: number[] }> = {
  internet: { providers: ['Spectranet', 'Smile', 'ipNX', 'FiberOne'], field: 'Customer ID', presets: [10000, 15000, 25000, 40000] },
  betting: { providers: ['Bet9ja', 'SportyBet', 'BetKing', '1xBet'], field: 'User ID', presets: [1000, 2000, 5000, 10000] },
  education: { providers: ['WAEC PIN', 'JAMB ePIN', 'NECO PIN', 'NABTEB PIN'], field: 'Phone number', presets: [3900, 4700, 6200, 9500] },
  water: { providers: ['Lagos Water Corp', 'FCT Water Board', 'Kaduna Water'], field: 'Account number', presets: [2500, 5000, 10000, 15000] },
}
export const BILL_FEE = (cat: BillCat, amount: number) => (cat === 'airtime' || cat === 'data' ? 0 : Math.min(150, Math.round(amount * 0.0029 * 100) / 100))
export const lookupName = (account: string) => (account.replace(/\D/g, '').length >= 8 ? useApp.getState().user.name.toUpperCase() : '')
/** Account-name lookup with the biller (live) or the local stand-in (demo). Resolves '' when not found. */
export async function lookupBiller(cat: BillCat, provider: string, account: string, plan?: string): Promise<string> {
  if (!LIVE) return lookupName(account)
  const { billsApi } = await import('@/lib/api')
  return billsApi.verify({ cat, provider, account: account.replace(/\s/g, ''), plan }).then((r) => r.name).catch(() => '')
}

export const BRANDS = [
  { id: 'Amazon', ini: 'AMZ', c: '#F0A33A', buy: 1640, sell: 1420, chg: 2.1 },
  { id: 'iTunes', ini: 'iT', c: '#d0d0d0', buy: 1600, sell: 1360, chg: 0.6 },
  { id: 'Steam', ini: 'ST', c: '#5B9BFF', buy: 1580, sell: 1310, chg: -0.8 },
  { id: 'Google Play', ini: 'GP', c: '#3DDC84', buy: 1590, sell: 1280, chg: 0.4 },
  { id: 'Apple', ini: 'AP', c: '#e6e6e6', buy: 1620, sell: 1390, chg: 1.2 },
  { id: 'Netflix', ini: 'NF', c: '#E5484D', buy: 1610, sell: 1250, chg: -0.3 },
  { id: 'Visa', ini: 'VS', c: '#4A8CFF', buy: 1660, sell: 1450, chg: 0.9 },
  { id: 'eBay', ini: 'eB', c: '#F5A524', buy: 1570, sell: 1240, chg: -1.1 },
]
export const COUNTRIES = ['United States', 'United Kingdom', 'Canada', 'Germany']
export const brandBy = (id: string) => BRANDS.find((b) => b.id.toLowerCase() === id.toLowerCase()) ?? BRANDS[0]!
export const VALID_VOUCHER = /^BSTR-[A-Z0-9]{4}-[A-Z0-9]{4,5}-[A-Z0-9]{4}$/

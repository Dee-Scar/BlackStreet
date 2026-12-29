import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeRef } from '@/lib/utils'
import { offerById, sellerById, type Offer } from '@/data/p2p'
import { LIVE } from '@/lib/env'

// Live-backend writes are loaded lazily so demo mode never downloads Firebase.
const api = () => import('@/lib/api')
const bg = (p: Promise<unknown>) => p.catch((e) => import('sonner').then(({ toast }) => toast.error('Could not save', { description: String((e as Error)?.message ?? e) })))

/* ───────────────────────── Types ───────────────────────── */

export type TxStatus =
  | 'completed' | 'processing' | 'reserved' | 'awaiting_seller' | 'awaiting_buyer'
  | 'disputed' | 'refunded' | 'released' | 'cancelled' | 'failed' | 'awaiting_agent'

export type TxKind = 'escrow' | 'p2p' | 'deposit' | 'withdrawal' | 'transfer' | 'release' | 'refund' | 'agent' | 'crypto' | 'sub' | 'cancel' | 'bill' | 'giftcard' | 'fx'

export type Txn = {
  id: string
  kind: TxKind
  title: string
  sub: string
  amount: number // signed NGN
  meta?: string // e.g. "1,000.00 USDT" or "Simulated"
  status: TxStatus
  at: number
  orderId?: string
}

export type OrderStatus = 'new' | 'reserved' | 'paid' | 'completed' | 'cancelled' | 'disputed' | 'refunded'

export type Order = {
  id: string
  offerId: string
  role: 'buyer' | 'seller'
  sellerId: string // counterparty id (seller for buy, buyer for sell)
  qty: number
  rate: number
  ngn: number
  method: string
  status: OrderStatus
  createdAt: number
  reservedAt?: number
  paidAt?: number
  confirmedAt?: number
  completedAt?: number
  cancelledAt?: number
  proof?: string
  feedback?: 'positive' | 'negative'
  disputeId?: string
}

export type Dispute = {
  id: string
  orderId: string
  reason: string
  description: string
  evidence: string[]
  status: 'review' | 'won' | 'lost'
  createdAt: number
}

export type Notification = {
  id: string
  kind: 'success' | 'info' | 'warn' | 'message' | 'community' | 'escrow' | 'agent' | 'security'
  title: string
  body: string
  at: number
  read: boolean
  to?: string
}

export type User = {
  name: string
  first: string
  handle: string
  email: string
  phone: string
  tier: 1 | 2 | 3
  kyc: 'none' | 'review' | 'approved'
  pinSet: boolean
  twoFA: boolean
  focus: string[]
  extras: string[]
  bio?: string
  country?: string
  /** small data-URL photo; absent = initials */
  avatar?: string
  language?: string
  tz?: string
}

export type AgentRequest = {
  id: string
  agentId: string
  serviceId: string
  platform: string
  account: string
  accountName: string
  notes: string
  ngn: number
  fee: number
  rate: number
  status: 'sent' | 'accepted' | 'awaiting_payment' | 'paid' | 'funded' | 'cancelled'
  createdAt: number
}

type State = {
  authed: boolean
  onboarded: boolean
  user: User
  hideBalances: boolean
  wallet: { available: number; reserved: number; pending: number; usdt: number; usdtReserved: number }
  myOffers: Offer[]
  txns: Txn[]
  orders: Order[]
  disputes: Dispute[]
  notifications: Notification[]
  agentRequests: AgentRequest[]
  joined: string[]
  following: string[]
  bankAccounts: { id: string; bank: string; last4: string; isDefault?: boolean; accountName?: string }[]
  prefs: Record<string, boolean>
  theme: 'dark' | 'dim' | 'light' | 'system'
  density: 'comfortable' | 'compact'
  reduceMotion: boolean
  accent: 'gold' | 'green' | 'blue' | 'violet'
}

type Actions = {
  login: (email?: string) => void
  signup: (p: { name: string; email: string; phone: string }) => void
  logout: () => void
  setOnboarded: (v?: boolean) => void
  setFocus: (focus: string[], extras: string[]) => void
  submitKyc: () => void
  approveKyc: () => void
  setPin: () => void
  toggleHide: () => void
  deposit: (amount: number, method: string) => Txn
  withdraw: (amount: number, fee: number, bank: string) => Txn
  transfer: (amount: number, to: string, handle: string) => Txn
  createOrder: (p: { offerId: string; qty: number; method: string; role?: 'buyer' | 'seller' }) => Order
  reserveOrder: (id: string) => void
  markPaid: (id: string, proof?: string) => void
  confirmReceipt: (id: string) => void
  completeOrder: (id: string) => void
  cancelOrder: (id: string) => void
  rateOrder: (id: string, v: 'positive' | 'negative') => void
  openDispute: (p: { orderId: string; reason: string; description: string; evidence: string[] }) => Dispute
  resolveDispute: (id: string, outcome: 'won' | 'lost') => void
  markRead: (id?: string) => void
  pushNote: (n: Omit<Notification, 'id' | 'at' | 'read'>) => void
  toggleJoin: (id: string) => void
  toggleFollow: (id: string) => void
  createAgentRequest: (p: Omit<AgentRequest, 'id' | 'status' | 'createdAt'>) => AgentRequest
  advanceAgentRequest: (id: string) => void
  cancelAgentRequest: (id: string) => void
  adjustWallet: (delta: Partial<State['wallet']>, tx?: Omit<Txn, 'at'>, n?: Omit<Notification, 'id' | 'at' | 'read'>) => void
  publishOffer: (o: Omit<Offer, 'id' | 'sellerId'>) => Offer
  simulateBuyerPaid: (id: string) => void
  setPref: (k: string, v: boolean) => void
  setAppearance: (p: Partial<Pick<State, 'theme' | 'density' | 'reduceMotion' | 'accent'>>) => void
  addBank: (bank: string, last4: string) => void
  removeBank: (id: string) => void
  setUser: (p: Partial<User>) => void
  reset: () => void
}

/* ───────────────────────── Seed ───────────────────────── */

const H = 3600_000
const now = Date.now()

const seedTxns: Txn[] = [
  { id: 'BS-P2P-88402', kind: 'escrow', title: 'P2P escrow reservation', sub: 'Buy USDT from Nkem Exchange', amount: -1612500, meta: '1,000.00 USDT', status: 'awaiting_seller', at: now - 0.5 * H, orderId: 'BS-P2P-88402' },
  { id: 'BS-P2P-88377', kind: 'p2p', title: 'P2P order · sell', sub: 'Sell USDT to Chidi Capital', amount: 675360, meta: '420.00 USDT', status: 'awaiting_buyer', at: now - 0.8 * H, orderId: 'BS-P2P-88377' },
  { id: 'BS-DEP-55120', kind: 'deposit', title: 'Deposit · bank transfer', sub: 'GTBank ••••4471', amount: 2000000, meta: 'Simulated', status: 'completed', at: now - 3 * H },
  { id: 'BS-WDR-44027', kind: 'withdrawal', title: 'Withdrawal to bank', sub: 'Access Bank ••••9013', amount: -350000, meta: 'Simulated', status: 'processing', at: now - 19 * H },
  { id: 'BS-TRF-21004', kind: 'transfer', title: 'Internal transfer', sub: 'To Chidi Kalu (@chidi.k)', amount: -120000, meta: 'Simulated', status: 'completed', at: now - 22 * H },
  { id: 'BS-P2P-88190', kind: 'release', title: 'P2P escrow release', sub: 'Released to Yemi FX', amount: -402000, meta: '250.00 USDT', status: 'released', at: now - 29 * H },
  { id: 'BS-P2P-88104', kind: 'p2p', title: 'P2P order · buy', sub: 'Buy USDT from Tari Digital', amount: 980000, meta: '608.00 USDT', status: 'disputed', at: now - 40 * H },
  { id: 'BS-RFD-10220', kind: 'refund', title: 'P2P escrow refund', sub: 'Returned from BS-P2P-87988', amount: 245000, meta: '152.00 USDT', status: 'refunded', at: now - 47 * H },
  { id: 'BS-P2P-87901', kind: 'p2p', title: 'P2P order · buy', sub: 'Buy USDT from Nkem Exchange', amount: -805000, meta: '500.00 USDT', status: 'completed', at: now - 72 * H },
  { id: 'BS-P2P-87854', kind: 'cancel', title: 'P2P order · cancelled', sub: 'Buyer did not pay in time', amount: 0, meta: '0.00 USDT', status: 'cancelled', at: now - 78 * H },
  { id: 'BS-AG-3318-0071', kind: 'agent', title: 'Wise payment · Kwame A.', sub: 'Agent request', amount: -683000, meta: '$420.00', status: 'awaiting_agent', at: now - 90 * H },
  { id: 'BS-CR-9920-4417', kind: 'crypto', title: 'USDT purchase', sub: 'Crypto market', amount: -805000, meta: '500.00 USDT', status: 'completed', at: now - 100 * H },
  { id: 'BS-SUB-1180-7734', kind: 'sub', title: 'Importers Guild', sub: 'Community subscription', amount: -12000, meta: 'Monthly', status: 'failed', at: now - 120 * H },
]

const seedOrders: Order[] = [
  { id: 'BS-P2P-88402', offerId: 'BS-OFR-2210', role: 'buyer', sellerId: 'nkem', qty: 1000, rate: 1612.5, ngn: 1612500, method: 'Bank transfer', status: 'paid', createdAt: now - 0.5 * H, reservedAt: now - 0.49 * H, paidAt: now - 0.42 * H },
  { id: 'BS-P2P-88377', offerId: 'BS-OFR-2211', role: 'seller', sellerId: 'chidi', qty: 420, rate: 1608, ngn: 675360, method: 'Mobile money', status: 'reserved', createdAt: now - 0.8 * H, reservedAt: now - 0.79 * H },
  { id: 'BS-P2P-88301', offerId: 'BS-OFR-2177', role: 'buyer', sellerId: 'yemi', qty: 250, rate: 1608, ngn: 402000, method: 'Wise', status: 'reserved', createdAt: now - 0.05 * H, reservedAt: now - 0.04 * H },
  { id: 'BS-P2P-88391', offerId: 'BS-OFR-2240', role: 'seller', sellerId: 'kunle', qty: 320, rate: 1611, ngn: 515520, method: 'Mobile money', status: 'paid', createdAt: now - 0.4 * H, reservedAt: now - 0.39 * H, paidAt: now - 0.06 * H, proof: 'transfer-receipt-88391.png' },
  { id: 'BS-P2P-88384', offerId: 'BS-OFR-2240', role: 'seller', sellerId: 'bisi', qty: 150, rate: 1611, ngn: 241650, method: 'Bank transfer', status: 'reserved', createdAt: now - 0.01 * H, reservedAt: now - 0.009 * H },
  { id: 'BS-P2P-88370', offerId: 'BS-OFR-2240', role: 'seller', sellerId: 'tariade', qty: 170, rate: 1611, ngn: 273870, method: 'Bank transfer', status: 'disputed', createdAt: now - 50 * H, reservedAt: now - 50 * H, paidAt: now - 49.5 * H, disputeId: 'BS-DSP-0417' },
]

const seedNotes: Notification[] = [
  { id: 'n1', kind: 'success', title: 'Verification approved', body: 'Your identity check passed. FX access unlocked.', at: now - 2 * 60_000, read: false, to: '/verification' },
  { id: 'n2', kind: 'message', title: 'Kwame Agyei replied', body: '“I can process the Wise payment today.”', at: now - 18 * 60_000, read: false, to: '/messages' },
  { id: 'n3', kind: 'community', title: 'Lagos FX Traders', body: 'New announcement pinned by the moderator.', at: now - 1 * H, read: false, to: '/communities/lagos-fx' },
  { id: 'n4', kind: 'escrow', title: 'Seller reserved 1,000 USDT', body: 'Nkem Exchange’s funds are locked for order BS-P2P-88402.', at: now - 2 * H, read: false, to: '/p2p/orders/BS-P2P-88402' },
  { id: 'n5', kind: 'agent', title: 'Funding request accepted', body: 'Ngozi Mbeki accepted your $300 Exness top-up.', at: now - 5 * H, read: true, to: '/agents/requests/BS-AG-3318-0071' },
  { id: 'n6', kind: 'security', title: 'New sign-in from Chrome on Windows', body: 'Lagos, Nigeria · If this wasn’t you, secure your account.', at: now - 26 * H, read: true, to: '/settings/security' },
  { id: 'n7', kind: 'warn', title: 'Subscription payment failed', body: 'Importers Guild · ₦12,000 could not be charged.', at: now - 48 * H, read: true, to: '/communities/importers-guild' },
]

const initial: State = {
  authed: false,
  onboarded: false,
  user: { name: 'Adeola Okafor', first: 'Adeola', handle: '@adeola', email: 'adeola@example.com', phone: '+234 801 234 5678', tier: 1, kyc: 'none', pinSet: false, twoFA: true, focus: ['p2p'], extras: ['fx'] },
  hideBalances: false,
  wallet: { available: 2480500, reserved: 860000, pending: 145000, usdt: 4120, usdtReserved: 640 },
  myOffers: [],
  txns: seedTxns,
  orders: seedOrders,
  disputes: [{ id: 'BS-DSP-0417', orderId: 'BS-P2P-88370', reason: 'Payment not received', description: 'Buyer marked the order as paid but no transfer arrived in my GTBank account.', evidence: ['gtbank-statement-08dec.pdf'], status: 'review', createdAt: now - 48 * H }],
  notifications: seedNotes,
  agentRequests: [
    { id: 'BS-AG-3318-0071', agentId: 'kwame', serviceId: 'kwame-0', platform: 'Exness — MT5', account: '40829117', accountName: 'Adeola Okafor', notes: 'Please fund before the London session opens.', ngn: 1612500, fee: 19350, rate: 1612.5, status: 'sent', createdAt: now - 3 * H },
  ],
  joined: ['lagos-fx'],
  following: [],
  bankAccounts: [
    { id: 'gtb', bank: 'GTBank', last4: '4471', isDefault: true },
    { id: 'access', bank: 'Access Bank', last4: '9013' },
  ],
  prefs: { p2p_push: true, p2p_email: true, p2p_sms: true, agent_push: true, agent_email: true, agent_sms: false, comm_push: true, comm_email: false, comm_sms: false, live_push: true, live_email: false, live_sms: false, sec_push: true, sec_email: true, sec_sms: true, mkt_push: false, mkt_email: false, mkt_sms: false, digest: true, quiet: true },
  theme: 'dark',
  density: 'comfortable',
  reduceMotion: false,
  accent: 'gold',
}

/** Live mode starts every account empty — balances, history and alerts come from the server. */
export const LIVE_BLANK: Partial<State> = {
  onboarded: false,
  user: { name: '', first: '', handle: '', email: '', phone: '', tier: 1, kyc: 'none', pinSet: false, twoFA: false, focus: [], extras: [] },
  wallet: { available: 0, reserved: 0, pending: 0, usdt: 0, usdtReserved: 0 },
  myOffers: [], txns: [], orders: [], disputes: [], notifications: [], agentRequests: [], joined: [], following: [], bankAccounts: [],
}
const start: State = LIVE ? { ...initial, ...LIVE_BLANK } as State : initial

const uid = () => Math.random().toString(36).slice(2, 9)

/* ───────────────────────── Store ───────────────────────── */

export const useApp = create<State & Actions>()(
  persist(
    (set, get) => {
      const addTx = (t: Omit<Txn, 'at'> & { at?: number }) => {
        const tx = { at: Date.now(), ...t }
        set((s) => ({ txns: [tx, ...s.txns.filter((x) => x.id !== tx.id)] }))
        return tx
      }
      const patchTx = (id: string, p: Partial<Txn>) => set((s) => ({ txns: s.txns.map((t) => (t.id === id ? { ...t, ...p } : t)) }))
      const patchOrder = (id: string, p: Partial<Order>) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, ...p } : o)) }))
      const note = (n: Omit<Notification, 'id' | 'at' | 'read'>) =>
        set((s) => ({ notifications: [{ ...n, id: uid(), at: Date.now(), read: false }, ...s.notifications] }))
      const W = (fn: (w: State['wallet']) => Partial<State['wallet']>) => set((s) => ({ wallet: { ...s.wallet, ...fn(s.wallet) } }))

      return {
        ...start,
        login: (email) => set((s) => ({ authed: true, user: email ? { ...s.user, email } : s.user })),
        signup: ({ name, email, phone }) =>
          set((s) => ({ authed: true, onboarded: false, user: { ...s.user, name, first: name.split(' ')[0] || name, email, phone, handle: '@' + (name.split(' ')[0] || 'you').toLowerCase() } })),
        logout: () => { if (LIVE) void api().then((a) => a.authApi.signOut()); set({ authed: false }) },
        setOnboarded: (v = true) => { set({ onboarded: v }); if (LIVE && get().authed) bg(api().then((a) => a.accountApi.savePrefs({ onboarded: v }))) },
        setFocus: (focus, extras) => { set((s) => ({ user: { ...s.user, focus, extras } })); if (LIVE && get().authed) bg(api().then((a) => a.accountApi.savePrefs({ focus, extras }))) },
        submitKyc: () => {
          set((s) => ({ user: { ...s.user, kyc: 'review' } }))
          note({ kind: 'info', title: 'Verification submitted', body: 'We’re reviewing your documents. Most checks finish within minutes.', to: '/verification/review' })
        },
        approveKyc: () => {
          set((s) => ({ user: { ...s.user, kyc: 'approved', tier: 2 } }))
          note({ kind: 'success', title: 'Verification approved', body: 'Tier 2 unlocked — ₦5,000,000 daily P2P and withdrawals.', to: '/verification/approved' })
        },
        setPin: () => set((s) => ({ user: { ...s.user, pinSet: true } })),
        toggleHide: () => set((s) => ({ hideBalances: !s.hideBalances })),

        deposit: (amount, method) => {
          W((w) => ({ available: w.available + amount }))
          note({ kind: 'success', title: 'Deposit received', body: `₦${amount.toLocaleString()} credited to your available balance.`, to: '/wallet' })
          return addTx({ id: makeRef('DEP'), kind: 'deposit', title: `Deposit · ${method}`, sub: 'GTBank ••••4471', amount, meta: 'Simulated', status: 'completed' })
        },
        withdraw: (amount, fee, bank) => {
          W((w) => ({ available: w.available - amount - fee, pending: w.pending + amount }))
          const tx = addTx({ id: makeRef('WDR'), kind: 'withdrawal', title: 'Withdrawal to bank', sub: bank, amount: -(amount + fee), meta: 'Simulated', status: 'processing' })
          setTimeout(() => {
            W((w) => ({ pending: Math.max(0, w.pending - amount) }))
            patchTx(tx.id, { status: 'completed' })
            note({ kind: 'success', title: 'Withdrawal settled', body: `₦${amount.toLocaleString()} arrived at ${bank}.`, to: `/wallet/history/${tx.id}` })
          }, 12000)
          return tx
        },
        transfer: (amount, to, handle) => {
          W((w) => ({ available: w.available - amount }))
          return addTx({ id: makeRef('TRF'), kind: 'transfer', title: 'Internal transfer', sub: `To ${to} (${handle})`, amount: -amount, meta: 'Simulated', status: 'completed' })
        },

        createOrder: ({ offerId, qty, method, role = 'buyer' }) => {
          const off = offerById(offerId)!
          const o: Order = { id: makeRef('P2P'), offerId, role, sellerId: off.sellerId, qty, rate: off.rate, ngn: Math.round(qty * off.rate * 100) / 100, method, status: 'new', createdAt: Date.now() }
          set((s) => ({ orders: [o, ...s.orders] }))
          return o
        },
        reserveOrder: (id) => {
          const o = get().orders.find((x) => x.id === id)!
          patchOrder(id, { status: 'reserved', reservedAt: Date.now() })
          const seller = sellerById(o.sellerId)!
          if (o.role === 'buyer') {
            W((w) => ({ available: w.available - o.ngn, reserved: w.reserved + o.ngn }))
            addTx({ id: o.id, orderId: o.id, kind: 'escrow', title: 'P2P escrow reservation', sub: `Buy USDT from ${seller.name}`, amount: -o.ngn, meta: `${o.qty.toFixed(2)} USDT`, status: 'reserved' })
            note({ kind: 'escrow', title: `${seller.name} reserved ${o.qty.toLocaleString()} USDT`, body: `Funds are locked for order ${o.id}. Pay within 30 minutes.`, to: `/p2p/orders/${o.id}` })
          } else {
            W((w) => ({ usdt: w.usdt - o.qty, usdtReserved: w.usdtReserved + o.qty }))
            note({ kind: 'escrow', title: `New order — ${o.qty.toLocaleString()} USDT reserved`, body: `${seller.name} opened ${o.id}. Your USDT is locked until it resolves.`, to: `/p2p/sell/${o.id}` })
            addTx({ id: o.id, orderId: o.id, kind: 'p2p', title: 'P2P order · sell', sub: `Sell USDT to ${seller.name}`, amount: o.ngn, meta: `${o.qty.toFixed(2)} USDT`, status: 'awaiting_buyer' })
          }
        },
        markPaid: (id, proof) => {
          const o = get().orders.find((x) => x.id === id)!
          patchOrder(id, { status: 'paid', paidAt: Date.now(), proof })
          patchTx(id, { status: o.role === 'buyer' ? 'awaiting_seller' : 'processing' })
        },
        confirmReceipt: (id) => {
          patchOrder(id, { confirmedAt: Date.now() })
          get().completeOrder(id)
        },
        completeOrder: (id) => {
          const o = get().orders.find((x) => x.id === id)!
          const seller = sellerById(o.sellerId)!
          patchOrder(id, { status: 'completed', completedAt: Date.now(), confirmedAt: o.confirmedAt ?? Date.now() })
          if (o.role === 'buyer') {
            W((w) => ({ reserved: Math.max(0, w.reserved - o.ngn), usdt: w.usdt + o.qty }))
            patchTx(id, { status: 'completed', title: 'P2P order · buy' })
            note({ kind: 'success', title: `${o.qty.toLocaleString()} USDT is in your wallet`, body: `${seller.name} confirmed your payment for ${o.id}.`, to: `/p2p/orders/${o.id}` })
          } else {
            W((w) => ({ available: w.available + o.ngn, usdtReserved: Math.max(0, w.usdtReserved - o.qty) }))
            patchTx(id, { status: 'completed', title: 'P2P order · sell' })
            note({ kind: 'success', title: 'Escrow released', body: `₦${o.ngn.toLocaleString()} from ${seller.name} is now available.`, to: `/p2p/sell/${o.id}` })
          }
        },
        cancelOrder: (id) => {
          const o = get().orders.find((x) => x.id === id)!
          if (o.status === 'reserved' || o.status === 'paid') {
            if (o.role === 'buyer') W((w) => ({ available: w.available + o.ngn, reserved: Math.max(0, w.reserved - o.ngn) }))
            else W((w) => ({ usdt: w.usdt + o.qty, usdtReserved: Math.max(0, w.usdtReserved - o.qty) }))
          }
          patchOrder(id, { status: 'cancelled', cancelledAt: Date.now() })
          patchTx(id, { status: 'cancelled', amount: 0, title: 'P2P order · cancelled', sub: 'Cancelled before payment' })
        },
        rateOrder: (id, v) => patchOrder(id, { feedback: v }),
        openDispute: ({ orderId, reason, description, evidence }) => {
          const d: Dispute = { id: makeRef('DSP'), orderId, reason, description, evidence, status: 'review', createdAt: Date.now() }
          set((s) => ({ disputes: [d, ...s.disputes] }))
          patchOrder(orderId, { status: 'disputed', disputeId: d.id })
          patchTx(orderId, { status: 'disputed' })
          note({ kind: 'warn', title: 'Dispute opened', body: `${d.id} — the reserved funds are frozen until a moderator decides.`, to: `/disputes/${d.id}` })
          return d
        },
        resolveDispute: (id, outcome) => {
          const d = get().disputes.find((x) => x.id === id)!
          const o = get().orders.find((x) => x.id === d.orderId)!
          set((s) => ({ disputes: s.disputes.map((x) => (x.id === id ? { ...x, status: outcome } : x)) }))
          if (outcome === 'won') {
            if (o.role === 'buyer') W((w) => ({ reserved: Math.max(0, w.reserved - o.ngn), usdt: w.usdt + o.qty }))
            else W((w) => ({ usdt: w.usdt + o.qty, usdtReserved: Math.max(0, w.usdtReserved - o.qty) }))
            patchOrder(o.id, { status: 'completed', completedAt: Date.now() })
            patchTx(o.id, { status: 'completed' })
          } else {
            if (o.role === 'buyer') W((w) => ({ reserved: Math.max(0, w.reserved - o.ngn) }))
            else W((w) => ({ usdtReserved: Math.max(0, w.usdtReserved - o.qty) }))
            patchOrder(o.id, { status: 'refunded' })
            patchTx(o.id, { status: 'released' })
          }
          note({ kind: outcome === 'won' ? 'success' : 'warn', title: outcome === 'won' ? 'Dispute resolved in your favour' : 'Dispute decided for the seller', body: `${d.id} · ${o.id}`, to: `/disputes/${d.id}` })
        },
        markRead: (id) => {
          const ids = get().notifications.filter((n) => !n.read && (!id || n.id === id)).map((n) => n.id)
          set((s) => ({ notifications: s.notifications.map((n) => (!id || n.id === id ? { ...n, read: true } : n)) }))
          if (LIVE) bg(api().then((a) => a.notesApi.markRead(ids)))
        },
        pushNote: note,
        toggleJoin: (id) => {
          set((s) => ({ joined: s.joined.includes(id) ? s.joined.filter((x) => x !== id) : [...s.joined, id] }))
          if (LIVE) bg(api().then((a) => a.accountApi.savePrefs({ joined: get().joined })))
        },
        toggleFollow: (id) => {
          set((s) => ({ following: s.following.includes(id) ? s.following.filter((x) => x !== id) : [...s.following, id] }))
          if (LIVE) bg(api().then((a) => a.accountApi.savePrefs({ following: get().following })))
        },
        createAgentRequest: (p) => {
          const r: AgentRequest = { ...p, id: makeRef('AG'), status: 'sent', createdAt: Date.now() }
          set((s) => ({ agentRequests: [r, ...s.agentRequests] }))
          addTx({ id: r.id, kind: 'agent', title: `${p.platform} funding request`, sub: 'Payment agent · settle directly', amount: -(p.ngn + p.fee), meta: `${(p.ngn / p.rate).toFixed(2)} est.`, status: 'awaiting_agent' })
          return r
        },
        advanceAgentRequest: (id) => {
          const order: AgentRequest['status'][] = ['sent', 'accepted', 'awaiting_payment', 'paid', 'funded']
          set((s) => ({
            agentRequests: s.agentRequests.map((r) => {
              if (r.id !== id) return r
              const i = order.indexOf(r.status)
              return { ...r, status: order[Math.min(order.length - 1, i + 1)]! }
            }),
          }))
          const r = get().agentRequests.find((x) => x.id === id)
          if (r?.status === 'funded') patchTx(id, { status: 'completed' })
        },
        cancelAgentRequest: (id) => {
          set((s) => ({ agentRequests: s.agentRequests.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r)) }))
          patchTx(id, { status: 'cancelled', amount: 0, sub: 'Cancelled before payment' })
        },
        adjustWallet: (delta, tx, n) => {
          // Live mode: balances come only from the server ledger. Never fake a balance change on the client.
          if (LIVE) { console.warn('[live] blocked local wallet change', delta, tx?.id); return }
          W((w) => Object.fromEntries(Object.entries(delta).map(([k, v]) => [k, (w[k as keyof typeof w] ?? 0) + (v ?? 0)])) as Partial<State['wallet']>)
          if (tx) addTx(tx)
          if (n) note(n)
        },
        publishOffer: (p) => {
          const off: Offer = { ...p, id: makeRef('OFR'), sellerId: 'me' }
          set((s) => ({ myOffers: [off, ...s.myOffers] }))
          setTimeout(() => {
            const buyer = ['femi', 'amaka', 'bisi'][Math.floor(Math.random() * 3)]!
            const qty = Math.min(off.available, Math.round((off.max / off.rate) * 0.4))
            const o: Order = { id: makeRef('P2P'), offerId: off.id, role: 'seller', sellerId: buyer, qty, rate: off.rate, ngn: Math.round(qty * off.rate * 100) / 100, method: off.methods[0] ?? 'Bank transfer', status: 'new', createdAt: Date.now() }
            set((s) => ({ orders: [o, ...s.orders] }))
            get().reserveOrder(o.id)
          }, 7000)
          return off
        },
        simulateBuyerPaid: (id) => {
          const o = get().orders.find((x) => x.id === id)
          if (!o || o.status !== 'reserved' || o.role !== 'seller') return
          get().markPaid(id, `transfer-receipt-${id.slice(-5)}.png`)
          note({ kind: 'escrow', title: 'Buyer marked the order as paid', body: `Check your account, then confirm receipt for ${id}.`, to: `/p2p/sell/${id}` })
        },
        setPref: (k, v) => { set((s) => ({ prefs: { ...s.prefs, [k]: v } })); if (LIVE) bg(api().then((a) => a.accountApi.savePrefs({ prefs: get().prefs }))) },
        setAppearance: (p) => set(p),
        addBank: (bank, last4) => set((s) => ({ bankAccounts: [...s.bankAccounts, { id: uid(), bank, last4 }] })),
        removeBank: (id) => { set((s) => ({ bankAccounts: s.bankAccounts.filter((b) => b.id !== id) })); if (LIVE) bg(api().then((a) => a.walletApi.removeBank(id))) },
        setUser: (p) => set((s) => ({ user: { ...s.user, ...p } })),
        reset: () => set({ ...initial, authed: true, onboarded: true }),
      }
    },
    LIVE
      ? { name: 'blackstreet-live', version: 1, partialize: (s) => ({ hideBalances: s.hideBalances, theme: s.theme, density: s.density, reduceMotion: s.reduceMotion, accent: s.accent }) as State & Actions }
      : { name: 'blackstreet-v1', version: 1 },
  ),
)

export const useUnread = () => useApp((s) => s.notifications.filter((n) => !n.read).length)

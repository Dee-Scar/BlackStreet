import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { rand } from '@/lib/utils'
import { useApp } from '@/store/app'
import { ccy, fxMerchantById, type FxTrade } from '@/data/markets'

/** Currency amount; pass `dp` to force fixed decimals ($5,000.00), otherwise up to 2. */
const fmt = (c: string, n: number, dp?: number) =>
  `${c === 'GHS' ? 'GH₵' : ccy(c)?.s ?? ''}${n.toLocaleString('en-US', dp === undefined ? { maximumFractionDigits: 2 } : { minimumFractionDigits: dp, maximumFractionDigits: dp })}`

type S = {
  trades: FxTrade[]
  open: (p: Pick<FxTrade, 'desk' | 'from' | 'to' | 'amount' | 'rate'>) => FxTrade
  markSent: (id: string, proof: string, kb: number) => void
  release: (id: string) => void
  dispute: (id: string) => void
  cancel: (id: string) => void
  rate: (id: string, stars: number) => void
}

const patch = (set: (f: (s: S) => Partial<S>) => void, id: string, p: Partial<FxTrade>) =>
  set((s) => ({ trades: s.trades.map((t) => (t.id === id ? { ...t, ...p } : t)) }))

export const useFxTrades = create<S>()(persist((set, get) => ({
  trades: [],
  open: (p) => {
    const t: FxTrade = { ...p, id: `BS-FX-${rand(1000, 9999)}-${rand(1000, 9999)}`, recv: Math.round(p.amount * p.rate * 100) / 100, status: 'reserved', createdAt: Date.now() }
    set((s) => ({ trades: [t, ...s.trades] }))
    const m = fxMerchantById(t.desk)
    useApp.getState().pushNote({ kind: 'escrow', title: `${m?.name ?? 'Merchant'} reserved ${fmt(t.to, t.recv)}`, body: `Escrow is open for ${t.id}. Send ${fmt(t.from, t.amount)} within 30 minutes.`, to: `/fx/orders/${t.id}` })
    return t
  },
  markSent: (id, proof, kb) => patch(set, id, { status: 'sent', sentAt: Date.now(), proof, proofKb: kb }),
  release: (id) => {
    const t = get().trades.find((x) => x.id === id)
    if (!t || t.status !== 'sent') return
    patch(set, id, { status: 'released', releasedAt: Date.now() })
    const m = fxMerchantById(t.desk)
    const toWallet = t.to === 'NGN'
    useApp.getState().adjustWallet(
      toWallet ? { available: t.recv } : {},
      { id: t.id, kind: 'fx', title: `FX exchange · ${t.from} → ${t.to}`, sub: `Released by ${m?.name ?? 'merchant'}`, amount: toWallet ? t.recv : 0, meta: fmt(t.from, t.amount), status: 'completed' },
      { kind: 'success', title: `${fmt(t.to, t.recv)} released`, body: toWallet ? `${m?.name} confirmed your transfer. The naira is in your wallet.` : `${m?.name} released ${fmt(t.to, t.recv)} to your account.`, to: `/fx/orders/${t.id}` },
    )
  },
  dispute: (id) => {
    patch(set, id, { status: 'disputed' })
    useApp.getState().pushNote({ kind: 'warn', title: 'FX dispute opened', body: `A moderator is reviewing ${id}. Escrow stays locked until a decision.`, to: `/fx/orders/${id}` })
  },
  cancel: (id) => patch(set, id, { status: 'cancelled' }),
  rate: (id, stars) => patch(set, id, { rating: stars }),
}), { name: 'blackstreet-fx-trades' }))

export const fxFmt = fmt

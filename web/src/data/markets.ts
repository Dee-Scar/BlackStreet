import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LIVE } from '@/lib/env'
import { isMobileNow } from '@/lib/device'

/** Real CoinGecko prices on the phone app in live mode; the desktop app keeps the original sample prices. Fixed when the app loads. */
const REAL = LIVE && isMobileNow()

export type Asset = {
  sym: string; name: string; price: number; change: number; cap: string; vol: string; supply: string; ath: string; range: [number, number]
  color: string; stable?: boolean; rank: number; history: number[]
}

export const assets: Asset[] = [
  { sym: 'USDT', name: 'Tether', price: 1, change: 0.01, cap: '$138.4B', vol: '$61.2B', supply: '138.4B USDT', ath: '$1.32 · 24 Jul 2018', range: [0.998, 1.001], color: '#26A17B', stable: true, rank: 3, history: [1, 1, 1, 1, 1, 1, 1] },
  { sym: 'USDC', name: 'USD Coin', price: 1, change: 0, cap: '$42.1B', vol: '$8.4B', supply: '42.1B USDC', ath: '$1.17 · 28 May 2019', range: [0.999, 1.001], color: '#2775CA', stable: true, rank: 7, history: [1, 1, 1, 1, 1, 1, 1] },
  { sym: 'BTC', name: 'Bitcoin', price: 94218.4, change: 2.14, cap: '$1.86T', vol: '$42.8B', supply: '19.81M BTC', ath: '$108,268.00 · 17 Dec 2024', range: [88104, 95402], color: '#F7931A', rank: 1, history: [89900, 90800, 88900, 92600, 91700, 93100, 94218] },
  { sym: 'ETH', name: 'Ethereum', price: 3284.9, change: -0.86, cap: '$395.2B', vol: '$21.1B', supply: '120.4M ETH', ath: '$4,878.26 · 10 Nov 2021', range: [3150, 3412], color: '#627EEA', rank: 2, history: [3310, 3390, 3250, 3180, 3350, 3312, 3284] },
  { sym: 'SOL', name: 'Solana', price: 212.46, change: 6.2, cap: '$101.4B', vol: '$5.9B', supply: '477.2M SOL', ath: '$263.21 · 19 Jan 2025', range: [188.2, 214.9], color: '#9945FF', rank: 5, history: [191, 196, 189, 199, 203, 200, 212] },
  { sym: 'BNB', name: 'BNB', price: 684.12, change: 0.42, cap: '$98.7B', vol: '$1.8B', supply: '144.3M BNB', ath: '$793.35 · 4 Dec 2024', range: [662, 691], color: '#F3BA2F', rank: 4, history: [672, 680, 668, 676, 690, 681, 684] },
]
export const assetBySym = (s: string) => assets.find((a) => a.sym.toLowerCase() === s.toLowerCase())
/** USD → NGN. Sample value in demo mode; in live mode the USDT/NGN market rate from CoinGecko. */
export let NGN_PER_USD = 1612.5

/* ── Live market data (live mode only) ─────────────────────────────────────
 * Real prices from CoinGecko's free public API (no key, CORS-enabled). The
 * shared `assets` objects are updated in place so every screen that reads them
 * shows real numbers; useMarket's `at` changes on each refresh to re-render. */
const CG_ID: Record<string, string> = { USDT: 'tether', USDC: 'usd-coin', BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', BNB: 'binancecoin' }
export const useMarket = create<{ at: number; ok: boolean; error: boolean }>()(() => ({ at: 0, ok: false, error: false }))
const big = (n: number) => (n >= 1e12 ? `${(n / 1e12).toFixed(2)}T` : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${Math.round(n).toLocaleString()}`)
const units = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.round(n).toLocaleString())
let loading: Promise<void> | null = null
export function loadMarkets(force = false) {
  if (!REAL) return Promise.resolve()
  if (loading) return loading
  if (!force && Date.now() - useMarket.getState().at < 55_000) return Promise.resolve()
  loading = (async () => {
    try {
      const ids = Object.values(CG_ID).join(',')
      const [list, ngn] = await Promise.all([
        fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${ids}&sparkline=true&price_change_percentage=24h`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
        fetch('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=ngn').then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
      ])
      if (ngn?.tether?.ngn) NGN_PER_USD = Number(ngn.tether.ngn)
      for (const a of assets) {
        const c = (list as { id: string; [k: string]: unknown }[]).find((x) => x.id === CG_ID[a.sym])
        if (!c) continue
        const n = (k: string) => Number(c[k] ?? 0)
        a.price = n('current_price')
        a.change = n('price_change_percentage_24h')
        a.cap = big(n('market_cap'))
        a.vol = big(n('total_volume'))
        a.supply = `${units(n('circulating_supply'))} ${a.sym}`
        a.rank = n('market_cap_rank') || a.rank
        a.range = [n('low_24h') || a.price, n('high_24h') || a.price]
        const athDate = c.ath_date ? new Date(String(c.ath_date)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
        a.ath = `${n('ath').toLocaleString(undefined, { maximumFractionDigits: 2 })}${athDate ? ' · ' + athDate : ''}`
        const spark = ((c.sparkline_in_7d as { price?: number[] } | undefined)?.price ?? []).filter(Number.isFinite)
        if (spark.length > 7) a.history = Array.from({ length: 7 }, (_, i) => spark[Math.round((i / 6) * (spark.length - 1))]!)
      }
      useMarket.setState({ at: Date.now(), ok: true, error: false })
    } catch {
      useMarket.setState({ error: true })
    } finally { loading = null }
  })()
  return loading
}

/** Prices for the ticker. Demo: small random walk around the sample prices. Live: real CoinGecko prices, refreshed every minute. */
export function useLivePrices() {
  const at = useMarket((s) => s.at)
  useEffect(() => {
    if (!REAL) return
    void loadMarkets()
    const t = setInterval(() => void loadMarkets(true), 60_000)
    return () => clearInterval(t)
  }, [])
  if (REAL) return { prices: Object.fromEntries(assets.map((a) => [a.sym, a.price])) as Record<string, number>, at: at || Date.now() }
  return useDemoPrices() // eslint-disable-line react-hooks/rules-of-hooks -- REAL is fixed when the app loads
}

function useDemoPrices() {
  const [p, setP] = useState(() => Object.fromEntries(assets.map((a) => [a.sym, a.price])) as Record<string, number>)
  const [at, setAt] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => {
      setP((prev) => Object.fromEntries(assets.map((a) => [a.sym, a.stable ? a.price : +(prev[a.sym]! * (1 + (Math.random() - 0.5) * 0.0016)).toFixed(a.price > 1000 ? 2 : 4)])))
      setAt(Date.now())
    }, 3000)
    return () => clearInterval(t)
  }, [])
  return { prices: p, at }
}

export type Trade = { id: string; side: 'buy' | 'sell'; sym: string; qty: number; usdt: number; rate: number; fee: number; netFee: number; at: number }
type CryptoState = {
  holdings: Record<string, number>
  avg: Record<string, number>
  watch: string[]
  trades: Trade[]
  record: (t: Trade) => void
  toggleWatch: (s: string) => void
}
export const useCrypto = create<CryptoState>()(persist((set) => ({
  holdings: { BTC: 0.00412, ETH: 0.084, SOL: 0.0575, USDC: 0, BNB: 0 },
  avg: { BTC: 88420.1, ETH: 3105.2, SOL: 176.4 },
  watch: ['BTC', 'SOL'],
  trades: [],
  record: (t) => set((s) => {
    const prev = s.holdings[t.sym] ?? 0
    const next = t.side === 'buy' ? prev + t.qty : Math.max(0, prev - t.qty)
    const avg = t.side === 'buy' ? ((s.avg[t.sym] ?? t.rate) * prev + t.rate * t.qty) / (prev + t.qty) : s.avg[t.sym] ?? t.rate
    return { holdings: { ...s.holdings, [t.sym]: +next.toFixed(8) }, avg: { ...s.avg, [t.sym]: avg }, trades: [t, ...s.trades] }
  }),
  toggleWatch: (sym) => set((s) => ({ watch: s.watch.includes(sym) ? s.watch.filter((x) => x !== sym) : [...s.watch, sym] })),
}), { name: 'blackstreet-crypto' }))

/* ───────── FX ───────── */
export const currencies = [
  { c: 'USD', n: 'US Dollar', s: '$', ngn: 1612.5 },
  { c: 'GBP', n: 'British Pound', s: '£', ngn: 2041.2 },
  { c: 'EUR', n: 'Euro', s: '€', ngn: 1748.9 },
  { c: 'NGN', n: 'Nigerian Naira', s: '₦', ngn: 1 },
  { c: 'GHS', n: 'Ghanaian Cedi', s: '₵', ngn: 104.3 },
  { c: 'KES', n: 'Kenyan Shilling', s: 'KSh', ngn: 12.48 },
] as const
export type Ccy = (typeof currencies)[number]['c']
export const ccy = (c: string) => currencies.find((x) => x.c === c)!

export type FxMerchant = {
  id: string; name: string; trades: number; completion: number; eta: number; spread: number; verified: boolean
  pairs: string[]; status: 'online' | 'busy' | 'offline'; disputes: number
  bank: { name: string; number: string; holder: string; swift: string }
}
export const fxMerchants: FxMerchant[] = [
  { id: 'adaeze-x', name: 'Adaeze Exchange', trades: 892, completion: 99.1, eta: 5, spread: 0, verified: true, pairs: ['USD', 'GBP', 'EUR'], status: 'online', disputes: 0, bank: { name: 'Chase Bank, USA', number: '4412 889 0231', holder: 'Adaeze Exchange LLC', swift: 'CHASUS33' } },
  { id: 'lagos-cap', name: 'Lagos Capital FX', trades: 2140, completion: 98.7, eta: 9, spread: 0.0016, verified: true, pairs: ['USD', 'CAD'], status: 'online', disputes: 2, bank: { name: 'Bank of America', number: '3390 114 7782', holder: 'Lagos Capital FX Inc', swift: 'BOFAUS3N' } },
  { id: 'sahara', name: 'Sahara Bureau', trades: 461, completion: 99.4, eta: 12, spread: 0.0023, verified: true, pairs: ['USD', 'AED'], status: 'busy', disputes: 0, bank: { name: 'Emirates NBD', number: '1015 902 3321', holder: 'Sahara Bureau FZE', swift: 'EBILAEAD' } },
  { id: 'kano-x', name: 'Kano Exchange Co.', trades: 1205, completion: 97.9, eta: 18, spread: 0.0045, verified: false, pairs: ['USD', 'CNY'], status: 'online', disputes: 4, bank: { name: 'HSBC UK', number: '4021 7733 09', holder: 'Kano Exchange Co Ltd', swift: 'HBUKGB4B' } },
  { id: 'delta-mh', name: 'Delta Money House', trades: 338, completion: 99.0, eta: 22, spread: 0.0065, verified: true, pairs: ['USD', 'ZAR'], status: 'offline', disputes: 1, bank: { name: 'Standard Bank SA', number: '0712 448 9910', holder: 'Delta Money House Pty', swift: 'SBZAZAJJ' } },
]
export const fxMerchantById = (id: string) => fxMerchants.find((m) => m.id === id)
/** Merchant's firm rate: `to` units per 1 `from`. */
export const deskRate = (m: FxMerchant, from: string, to: string) => (ccy(from).ngn / ccy(to).ngn) * (1 - m.spread)

/* FX escrow trade: rate locked → merchant funds reserved → you pay → merchant releases */
export const FX_PAY_MS = 30 * 60_000
export const FX_RELEASE_MS = 20_000 // simulated merchant confirmation after you mark sent
export type FxTrade = {
  id: string; desk: string; from: string; to: string; amount: number; recv: number; rate: number
  status: 'reserved' | 'sent' | 'released' | 'disputed' | 'cancelled'
  createdAt: number; sentAt?: number; releasedAt?: number; proof?: string; proofKb?: number; rating?: number
}

export type Enquiry = { id: string; from: string; to: string; amount: number; recv: number; merchant: string; status: 'completed' | 'awaiting' | 'expired' | 'quoted'; at: number }
type FxState = { enquiries: Enquiry[]; add: (e: Enquiry) => void; patch: (id: string, p: Partial<Enquiry>) => void }
const H = 3_600_000
export const useFx = create<FxState>()(persist((set) => ({
  enquiries: [
    { id: 'BS-FX-7741-2290', from: 'USD', to: 'NGN', amount: 1000, recv: 1612500, merchant: 'Adaeze Exchange', status: 'completed', at: Date.now() - 26 * H },
    { id: 'BS-FX-7698-1134', from: 'GBP', to: 'GHS', amount: 640, recv: 12480, merchant: 'Sahara Bureau', status: 'awaiting', at: Date.now() - 3 * H },
    { id: 'BS-FX-7612-9087', from: 'EUR', to: 'KES', amount: 2000, recv: 284000, merchant: 'Delta Money House', status: 'expired', at: Date.now() - 80 * H },
  ],
  add: (e) => set((s) => ({ enquiries: [e, ...s.enquiries] })),
  patch: (id, p) => set((s) => ({ enquiries: s.enquiries.map((e) => (e.id === id ? { ...e, ...p } : e)) })),
}), { name: 'blackstreet-fx' }))

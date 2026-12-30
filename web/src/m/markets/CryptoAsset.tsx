import { toast } from 'sonner'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Check, Loader2, SearchX, Star, TrendingDown, TrendingUp, X } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { assetBySym, NGN_PER_USD, useCrypto, useLivePrices, type Trade } from '@/data/markets'
import { cn, formatInputAmount, mmss, ngn, parseAmount, sleep } from '@/lib/utils'
import { MDetails, mBtn } from '@/m/p2p/shared'
import { BarChart, bars } from './shared'
import { LIVE } from '@/lib/env'

const RANGES = ['1H', '1D', '1W', '1M', '1Y', 'All'] as const
const NET_FEE_NGN = 1240
const LOCK = 30

export default function MCryptoAsset() {
  const { sym = '' } = useParams()
  const nav = useNavigate()
  const a = assetBySym(sym)
  const { prices, at } = useLivePrices()
  const wallet = useApp((s) => s.wallet)
  const adjust = useApp((s) => s.adjustWallet)
  const { holdings, record, watch, toggleWatch } = useCrypto()
  const [range, setRange] = useState<(typeof RANGES)[number]>('1W')
  const [side, setSide] = useState<'buy' | 'sell' | null>(null)
  const [amount, setAmount] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [lock, setLock] = useState<{ price: number; until: number } | null>(null)
  const [left, setLeft] = useState(LOCK)
  const [busy, setBusy] = useState(false)
  const [since, setSince] = useState(0)
  useTitle(a?.name ?? 'Asset')

  useEffect(() => { setSince(0); const t = setInterval(() => setSince((s) => s + 1), 1000); return () => clearInterval(t) }, [at])
  useEffect(() => {
    if (!lock) return
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((lock.until - Date.now()) / 1000))
      setLeft(l)
      if (l === 0) setLock({ price: (prices[a!.sym] ?? a!.price) * NGN_PER_USD, until: Date.now() + LOCK * 1000 })
    }, 500)
    return () => clearInterval(t)
  }, [lock]) // eslint-disable-line
  const series = useMemo(() => (a ? bars(a.history, 16, 0.01 * (RANGES.indexOf(range) + 1), RANGES.indexOf(range)) : []), [a, range])

  if (!a) return (
    <div>
      <MHeader back="/crypto" title="Asset" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Asset not found</p></div>
    </div>
  )
  const usd = prices[a.sym] ?? a.price
  const price = usd * NGN_PER_USD
  const held = a.sym === 'USDT' ? wallet.usdt : holdings[a.sym] ?? 0
  const dp = a.stable ? 2 : a.price > 1000 ? 4 : 3
  const up = a.change >= 0
  const [lo, hi] = a.range.map((v) => v * NGN_PER_USD)

  // Buy: amount in NGN. Sell: amount in asset units. Both settle in the NGN wallet.
  const amt = parseAmount(amount)
  const rate = lock?.price ?? price
  const qty = side === 'buy' ? Math.max(0, (amt - NET_FEE_NGN) / rate) : amt
  const ngnValue = side === 'buy' ? amt : Math.max(0, amt * rate - NET_FEE_NGN)
  const err = !amt ? 'Enter an amount' : side === 'buy' ? (amt < 5000 ? 'Minimum is ₦5,000' : amt > wallet.available ? 'Not enough naira balance' : '') : amt > held ? `You hold ${held.toFixed(dp)} ${a.sym}` : amt * rate < 5000 ? 'Minimum is ₦5,000' : ''

  const open = (s: 'buy' | 'sell') => { if (LIVE) { toast('Crypto trading is coming soon', { description: 'We’re finishing licensing with our custody partner. Prices here are live for reference.' }); return } setSide(s); setAmount(s === 'buy' ? '1,000,000' : formatInputAmount((held / 2).toFixed(dp))) }
  const review = () => { setLock({ price, until: Date.now() + LOCK * 1000 }); setLeft(LOCK); setConfirm(true) }
  const execute = async () => {
    if (!side) return
    setBusy(true); await sleep(1000)
    const id = `CRX-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`
    const t: Trade = { id, side, sym: a.sym, qty: +qty.toFixed(8), usdt: ngnValue / NGN_PER_USD, rate: rate / NGN_PER_USD, fee: 0, netFee: NET_FEE_NGN / NGN_PER_USD, at: Date.now() }
    adjust(
      side === 'buy' ? { available: -amt, ...(a.sym === 'USDT' ? { usdt: qty } : {}) } : { available: ngnValue, ...(a.sym === 'USDT' ? { usdt: -amt } : {}) },
      { id, kind: 'crypto', title: `${side === 'buy' ? 'Bought' : 'Sold'} ${a.sym}`, sub: 'Crypto · NGN wallet', amount: side === 'buy' ? -amt : ngnValue, meta: `${qty.toFixed(dp)} ${a.sym}`, status: 'completed' },
    )
    record(t)
    setBusy(false); setConfirm(false); setSide(null); setLock(null)
    nav(`/crypto/receipt/${id}`)
  }

  return (
    <div>
      <MHeader back="/crypto" title={a.name} right={<MIconBtn icon={Star} label={watch.includes(a.sym) ? 'Remove from watchlist' : 'Add to watchlist'} className={cn('border-0 bg-transparent', watch.includes(a.sym) && 'text-gold [&_svg]:fill-current')} onClick={() => toggleWatch(a.sym)} />} />
      <div className="flex flex-wrap items-center gap-2.5">
        <p className="font-display text-[30px] leading-none font-bold tracking-[-0.02em] num">{ngn(price, price > 1e4 ? 0 : 2)}</p>
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', up ? 'bg-green/15 text-green' : 'bg-red/15 text-red')}>{up ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}{up ? '+' : ''}{a.change.toFixed(2)}%</span>
      </div>
      <p className="mt-1.5 text-xs text-ink-3">≈ ${usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · updated {since}s ago</p>

      <BarChart key={range} data={series} height={150} up={up} className="mt-5" />
      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {RANGES.map((r) => <button key={r} type="button" onClick={() => setRange(r)} className={cn('h-8 rounded-[8px] border text-xs font-medium transition-colors', range === r ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>{r}</button>)}
      </div>

      <MDetails className="mt-4" rows={[
        ['Your holdings', `${held.toFixed(dp)} ${a.sym}`],
        ['Value', ngn(held * price, 0), 'text-gold'],
        ['24h high', ngn(hi!, hi! > 1e4 ? 0 : 2)],
        ['24h low', ngn(lo!, lo! > 1e4 ? 0 : 2)],
      ]} />

      <MBottomAction>
        <button type="button" className={mBtn.ghost} disabled={held <= 0} onClick={() => open('sell')}><ArrowUpRight className="size-[18px]" />Sell</button>
        <button type="button" className={mBtn.gold} onClick={() => open('buy')}><ArrowDownLeft className="size-[18px]" />Buy {a.sym}</button>
      </MBottomAction>

      <MSheet open={!!side && !confirm} onClose={() => setSide(null)} title={side === 'buy' ? `Buy ${a.sym}` : `Sell ${a.sym}`}>
        <div className="rounded-[16px] border border-line bg-surface-2 px-4 py-4 text-center">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{side === 'buy' ? 'You pay' : 'You sell'}</p>
          <div className="mt-1 flex items-baseline justify-center gap-1 font-display font-bold">
            {side === 'buy' && <span className="text-[24px] text-ink-3">₦</span>}
            <input inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} className="w-full max-w-[220px] bg-transparent text-center text-[34px] outline-none num" />
            {side === 'sell' && <span className="text-[16px] text-ink-3">{a.sym}</span>}
          </div>
          <p className="mt-1 text-xs text-ink-3">{side === 'buy' ? `≈ ${qty.toFixed(dp)} ${a.sym}` : `≈ ${ngn(ngnValue)}`} · balance {side === 'buy' ? ngn(wallet.available, 0) : `${held.toFixed(dp)} ${a.sym}`}</p>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {[0.25, 0.5, 0.75, 1].map((p) => <button key={p} type="button" onClick={() => setAmount(formatInputAmount(side === 'buy' ? String(Math.floor(wallet.available * p)) : (held * p).toFixed(dp)))} className="h-9 rounded-full border border-line-strong text-[13px] font-medium text-ink-2">{p === 1 ? 'Max' : `${p * 100}%`}</button>)}
        </div>
        {err && amt > 0 && <p className="mt-3 text-center text-xs text-red">{err}</p>}
        <button type="button" disabled={!!err} onClick={review} className={cn(mBtn.gold, 'mt-4 w-full flex-none')}><ArrowRight className="size-[18px]" />Review {side === 'buy' ? 'purchase' : 'sale'}</button>
      </MSheet>

      <MSheet open={confirm} onClose={() => !busy && setConfirm(false)}>
        <div className="-mt-1 mb-4 flex items-center justify-between"><h3 className="font-display text-lg font-bold">Confirm {side === 'buy' ? 'purchase' : 'sale'}</h3><button type="button" aria-label="Close" onClick={() => setConfirm(false)} className="grid size-8 place-items-center rounded-full bg-surface-3"><X className="size-4" /></button></div>
        <div className="rounded-[16px] bg-surface-2 px-4 py-5 text-center">
          <p className="font-display text-[30px] font-bold num">{qty.toFixed(dp)} {a.sym}</p>
          <p className="mt-0.5 text-[13px] text-ink-3">≈ {ngn(qty * rate)}</p>
        </div>
        <div className="mt-2 text-[13px]">
          {[['Price', `${ngn(rate, rate > 1e4 ? 0 : 2)} / ${a.sym}`], [side === 'buy' ? 'Pay from' : 'Paid to', 'NGN wallet'], ['Network fee', ngn(NET_FEE_NGN, 0)], ['Rate expires in', mmss(left)]].map(([l, v], i) => (
            <div key={l} className={cn('flex justify-between py-3', i > 0 && 'border-t border-line')}><span className="text-ink-3">{l}</span><span className={cn('font-medium', l === 'Rate expires in' && 'font-mono text-gold')}>{v}</span></div>
          ))}
          <div className="flex justify-between border-t border-line py-3"><span className="font-semibold">{side === 'buy' ? 'Total' : 'You receive'}</span><span className="font-display text-[18px] font-bold text-gold num">{ngn(side === 'buy' ? amt : ngnValue)}</span></div>
        </div>
        <button type="button" disabled={busy} onClick={execute} className={cn(mBtn.gold, 'mt-2 w-full flex-none')}>{busy ? <Loader2 className="size-[18px] animate-spin" /> : <Check className="size-[18px]" />}{busy ? 'Filling order…' : `Confirm ${side === 'buy' ? 'purchase' : 'sale'}`}</button>
        <p className="mt-3 text-center text-xs text-ink-3">Crypto prices move fast. This order fills at the quoted rate.</p>
      </MSheet>
    </div>
  )
}

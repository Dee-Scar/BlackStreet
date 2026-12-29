import { toast } from 'sonner'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Trophy, TrendingUp, TrendingDown, ArrowDown, ArrowRight, Check, Clock, Star, ShieldCheck, SearchX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { BackLink, Badge, Button, Empty, Modal, Panel, Row } from '@/components/ui'
import { Shine } from '@/components/fx'
import { assetBySym, NGN_PER_USD, useCrypto, useLivePrices, type Trade } from '@/data/markets'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { CoinIcon } from './CryptoMarkets'
import { LIVE } from '@/lib/env'

const usd = (n: number, dp = 2) => `$${n.toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp })}`
const ranges = ['24H', '7D', '1M', '1Y', 'All'] as const
const labels: Record<(typeof ranges)[number], string[]> = {
  '24H': ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'], '7D': ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Today'],
  '1M': ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'Now'], '1Y': ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Now'], All: ['2020', '2021', '2022', '2023', '2024', '2025', 'Now'],
}
const LOCK = 45

export default function CryptoAsset() {
  const { sym = '' } = useParams()
  const nav = useNavigate()
  const a = assetBySym(sym)
  const { prices } = useLivePrices()
  const wallet = useApp((s) => s.wallet)
  const tier = useApp((s) => s.user.tier)
  const adjust = useApp((s) => s.adjustWallet)
  const { holdings, avg, record, watch, toggleWatch } = useCrypto()
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [range, setRange] = useState<(typeof ranges)[number]>('7D')
  const [amount, setAmount] = useState('500.00')
  const [lockLeft, setLockLeft] = useState(LOCK)
  const [locked, setLocked] = useState<number | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  useTitle(a?.name ?? 'Asset', a ? `${a.sym} · live rate` : '')
  const live = a ? prices[a.sym]! : 0
  useEffect(() => { setLocked(live) }, [a?.sym]) // eslint-disable-line
  useEffect(() => {
    const t = setInterval(() => setLockLeft((v) => { if (v <= 1) { setLocked(null); return LOCK } return v - 1 }), 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { if (locked === null) setLocked(live) }, [locked, live])
  const series = useMemo(() => {
    if (!a) return []
    const base = a.history
    const k = ranges.indexOf(range)
    return base.map((v, i) => v * (1 + Math.sin(i * (k + 1.3)) * 0.012 * k))
  }, [a, range])

  if (!a) return <div className="card"><Empty icon={SearchX} title="Asset not found" action={<Button to="/crypto">All markets</Button>} /></div>
  const rate = locked ?? live
  const payNgn = a.sym === 'USDT'
  const payCcy = payNgn ? 'NGN' : 'USDT'
  const payPrice = payNgn ? NGN_PER_USD : 1 // pay-currency per USD
  const held = a.sym === 'USDT' ? wallet.usdt : holdings[a.sym] ?? 0
  const payBal = payNgn ? wallet.available : wallet.usdt
  const amt = parseAmount(amount)
  // Buy: amount is in pay currency. Sell: amount is in asset units.
  const grossUsd = side === 'buy' ? amt / payPrice : amt * rate
  const bsFee = grossUsd * 0.0025
  const netFee = a.stable ? 0 : 0.42
  const receive = side === 'buy' ? Math.max(0, (grossUsd - bsFee - netFee) / rate) : Math.max(0, (grossUsd - bsFee - netFee) * payPrice)
  const max = side === 'buy' ? payBal : held
  const err = !amt ? '' : grossUsd < 5 ? 'Minimum trade is $5.00' : amt > max ? `Insufficient ${side === 'buy' ? payCcy : a.sym} balance` : ''
  const qtyDp = a.stable ? 2 : a.price > 1000 ? 5 : 4
  const hi = Math.max(...series), lo = Math.min(...series)
  const pnl = avg[a.sym] ? (live - avg[a.sym]!) * held : 0
  const dayChange = (a.change / 100) * live

  const execute = async () => {
    setBusy(true); await sleep(1100)
    const id = `CRX-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`
    const qty = side === 'buy' ? receive : amt
    const t: Trade = { id, side, sym: a.sym, qty: +qty.toFixed(8), usdt: side === 'buy' ? amt : receive, rate, fee: bsFee, netFee, at: Date.now() }
    if (a.sym === 'USDT') {
      adjust(side === 'buy' ? { available: -amt, usdt: qty } : { available: receive, usdt: -amt }, { id, kind: 'crypto', title: `${side === 'buy' ? 'Bought' : 'Sold'} USDT`, sub: 'Crypto · market order', amount: side === 'buy' ? -amt : receive, meta: `${qty.toFixed(2)} USDT`, status: 'completed' })
    } else {
      adjust({ usdt: side === 'buy' ? -amt : receive }, { id, kind: 'crypto', title: `${side === 'buy' ? 'Bought' : 'Sold'} ${a.sym}`, sub: `Crypto · paid in USDT`, amount: Math.round((side === 'buy' ? -amt : receive) * NGN_PER_USD), meta: `${qty.toFixed(qtyDp)} ${a.sym}`, status: 'completed' })
      record(t)
    }
    if (a.sym === 'USDT') record(t)
    setBusy(false); setConfirm(false)
    nav(`/crypto/receipt/${id}`)
  }

  return (
    <div>
      <BackLink to="/crypto">All markets</BackLink>
      <div className="mb-6 flex items-center gap-4">
        <CoinIcon sym={a.sym} color={a.color} size={52} />
        <div className="flex-1">
          <div className="flex items-center gap-3"><h1 className="font-display text-[30px] font-bold">{a.name}</h1><span className="font-mono text-sm text-ink-3">{a.sym}</span><Badge tone="blue" icon={Trophy}>Rank #{a.rank}</Badge>
            <button onClick={() => toggleWatch(a.sym)} aria-label="Watch"><Star className={cn('size-4', watch.includes(a.sym) ? 'fill-gold text-gold' : 'text-ink-3 hover:text-ink')} /></button></div>
          <p className="text-[13px] text-ink-3">Settled from your BlackStreet wallet · minimum trade $5.00</p>
        </div>
        <div className="text-right">
          <m.p key={live} initial={{ opacity: 0.5, y: -2 }} animate={{ opacity: 1, y: 0 }} className="font-display text-[32px] font-bold num">{usd(live)}</m.p>
          <p className={cn('flex items-center justify-end gap-1.5 text-[13px]', a.change >= 0 ? 'text-green' : 'text-red')}>{a.change >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}{a.change >= 0 ? '+' : ''}{a.change}% · {dayChange >= 0 ? '+' : '−'}{usd(Math.abs(dayChange))} today</p>
        </div>
      </div>

      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Price" action={<div className="flex gap-1">{ranges.map((r) => <button key={r} onClick={() => setRange(r)} className={cn('relative rounded-[8px] px-3 py-1 text-xs font-semibold', range === r ? 'text-ink' : 'text-ink-3 hover:text-ink')}>{range === r && <m.span layoutId="range-pill" className="absolute inset-0 rounded-[8px] bg-surface-3" />}<span className="relative">{r}</span></button>)}</div>}>
            <div className="flex h-[230px] items-end gap-3">
              {series.map((v, i) => {
                const h = hi === lo ? 60 : 25 + ((v - lo) / (hi - lo)) * 75
                return (
                  <div key={i} className="group flex flex-1 flex-col items-center gap-2">
                    <span className="font-mono text-[10px] text-ink-3 opacity-0 transition-opacity group-hover:opacity-100">{usd(v, v > 100 ? 0 : 3)}</span>
                    <m.div className={cn('w-full rounded-t-[6px]', i === series.length - 1 ? 'bg-gold' : 'bg-surface-3 group-hover:bg-line-strong')} initial={{ height: 0 }} animate={{ height: `${h * 1.8}px` }} transition={{ type: 'spring', stiffness: 110, damping: 18, delay: i * 0.04 }} />
                    <span className={cn('text-[11px]', i === series.length - 1 ? 'font-semibold text-gold' : 'text-ink-3')}>{labels[range][i]}</span>
                  </div>
                )
              })}
            </div>
          </Panel>
          <Panel title="Market stats">
            <Row label="Market cap" value={<span className="font-mono">{a.cap}</span>} /><Row label="24h volume" value={<span className="font-mono">{a.vol}</span>} />
            <Row label="Circulating supply" value={<span className="font-mono">{a.supply}</span>} /><Row label="All-time high" value={<span className="font-mono">{a.ath}</span>} />
            <Row label="7-day range" value={<span className="font-mono">{usd(a.range[0])} – {usd(a.range[1])}</span>} />
          </Panel>
        </div>

        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="grid grid-cols-2 border-b border-line">
              {(['buy', 'sell'] as const).map((s) => (
                <button key={s} onClick={() => { setSide(s); setAmount(s === 'buy' ? '500.00' : formatInputAmount(Math.min(held, held / 2).toFixed(qtyDp))) }} className={cn('relative py-3.5 font-display font-semibold capitalize', side === s ? 'text-gold' : 'text-ink-3 hover:text-ink')}>
                  {s}{side === s && <m.span layoutId="trade-side" className="absolute inset-x-0 bottom-0 h-0.5 bg-gold" />}
                </button>
              ))}
            </div>
            <div className="p-5">
              <div className={cn('rounded-[12px] border bg-surface-2 p-4', err ? 'border-red/70' : 'border-line')}>
                <div className="flex justify-between text-[11px] text-ink-3"><span>{side === 'buy' ? 'You pay' : 'You sell'}</span><span>Balance {side === 'buy' ? (payNgn ? ngn(payBal) : `${payBal.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`) : `${held.toFixed(qtyDp)} ${a.sym}`}</span></div>
                <div className="mt-1.5 flex items-center gap-3"><input value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-display text-[28px] font-semibold outline-none num" /><span className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5 text-sm font-semibold">{side === 'buy' ? payCcy : a.sym}</span></div>
                <div className="mt-3 grid grid-cols-4 gap-1.5">{[0.25, 0.5, 0.75, 1].map((p) => <button key={p} onClick={() => setAmount(formatInputAmount((max * p).toFixed(side === 'buy' ? 2 : qtyDp)))} className="rounded-[7px] bg-surface-3 py-1.5 text-[11px] text-ink-2 hover:text-gold">{p === 1 ? 'Max' : `${p * 100}%`}</button>)}</div>
              </div>
              {err && <p className="mt-1.5 text-xs text-red">{err}</p>}
              <div className="my-3 flex justify-center"><span className="grid size-8 place-items-center rounded-full border border-line bg-surface-3 text-ink-2"><ArrowDown className="size-4" /></span></div>
              <div className="rounded-[12px] border border-line bg-surface-2 p-4">
                <div className="flex justify-between text-[11px] text-ink-3"><span>You receive</span><span>estimated</span></div>
                <div className="mt-1.5 flex items-center gap-3"><m.span key={receive.toFixed(6)} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="min-w-0 flex-1 truncate font-display text-[28px] font-semibold num">{side === 'buy' ? receive.toFixed(qtyDp) : receive.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</m.span><span className="rounded-full bg-surface-3 px-3 py-1.5 text-sm font-semibold">{side === 'buy' ? a.sym : payCcy}</span></div>
              </div>
              <div className="mt-4 text-[13px]">
                <Row className="py-1.5" label="Rate" value={`1 ${a.sym} = ${usd(rate)}`} /><Row className="py-1.5" label="Network fee" value={usd(netFee)} />
                <Row className="py-1.5" label="BlackStreet fee" value={`${usd(bsFee)} (0.25%)`} />
                <Row className="py-1.5" label="Rate locked for" value={<span className={cn('font-mono', lockLeft < 10 ? 'text-red' : 'text-amber')}>00:{String(lockLeft).padStart(2, '0')}</span>} />
              </div>
              {tier < 2
                ? <Button block size="lg" icon={ShieldCheck} className="mt-4" to="/verification">Verify to trade</Button>
                : <Button block size="lg" iconRight={ArrowRight} disabled={!amt || !!err} className="group mt-4" onClick={() => { if (LIVE) { toast('Crypto trading is coming soon', { description: 'We’re finishing licensing with our custody partner. Prices here are live for reference.' }); return } setConfirm(true) }}>Review {side === 'buy' ? 'purchase' : 'sale'}<Shine /></Button>}
            </div>
          </section>
          <Panel title={`Your ${a.sym}`}>
            <p className="font-display text-[26px] font-bold num">{held.toFixed(qtyDp)} {a.sym}</p>
            <p className="text-xs text-ink-3">{usd(held * live)} · {ngn(held * live * NGN_PER_USD, 0)}</p>
            {avg[a.sym] && <div className="mt-3"><Row label="Average buy price" value={usd(avg[a.sym]!)} /><Row label="Unrealised profit" value={`${pnl >= 0 ? '+' : '−'}${usd(Math.abs(pnl))} (${(((live - avg[a.sym]!) / avg[a.sym]!) * 100).toFixed(1)}%)`} valueClass={pnl >= 0 ? 'text-green' : 'text-red'} /></div>}
          </Panel>
        </div>
      </div>

      <Modal open={confirm} onClose={() => !busy && setConfirm(false)}>
        <span className="grid size-11 place-items-center rounded-[10px] bg-gold-soft font-display text-lg font-bold text-gold">{a.sym === 'BTC' ? '₿' : a.sym[0]}</span>
        <h3 className="mt-4 font-display text-[22px] font-bold">Confirm this {side === 'buy' ? 'purchase' : 'sale'}?</h3>
        <p className="mt-2 text-sm text-ink-2">{side === 'buy' ? `We will convert ${amount} ${payCcy} from your wallet into ${a.name}` : `We will sell ${amount} ${a.sym} for ${payCcy}`} at the rate shown. Crypto trades settle instantly and cannot be reversed.</p>
        <div className="-mx-7 mt-5 border-y border-line px-7 py-2 text-[13px]">
          <Row className="py-1.5" label={side === 'buy' ? 'You pay' : 'You sell'} value={<span className="font-mono">{amount} {side === 'buy' ? payCcy : a.sym}</span>} />
          <Row className="py-1.5" label="You receive" value={<span className="font-mono text-gold">{side === 'buy' ? `${receive.toFixed(qtyDp)} ${a.sym}` : `${receive.toFixed(2)} ${payCcy}`}</span>} />
          <Row className="py-1.5" label="Rate" value={<span className="font-mono">1 {a.sym} = {usd(rate)}</span>} />
          <Row className="py-1.5" label="Fees" value={`${usd(bsFee + netFee)} total`} /><Row className="py-1.5" label="Settles" value="instantly to your wallet" />
        </div>
        <p className="mt-4 flex items-center gap-2 text-[13px] text-ink-2"><Clock className="size-4 text-amber" />This rate is locked for <AnimatePresence mode="popLayout"><m.span key={lockLeft} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="font-mono">00:{String(lockLeft).padStart(2, '0')}</m.span></AnimatePresence>. After that we re-quote.</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="ghost" onClick={() => setConfirm(false)} disabled={busy}>Cancel</Button><Button icon={Check} loading={busy} onClick={execute}>Confirm {side === 'buy' ? 'purchase' : 'sale'}</Button></div>
      </Modal>
    </div>
  )
}

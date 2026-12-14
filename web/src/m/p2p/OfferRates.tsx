import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowRight, Check, ChevronDown, CircleCheck, ListChecks, Loader2, Plus, TrendingDown, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { MBottomAction, MHeader, MSheet } from '@/components/mobile'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { clearDraft, loadDraft, MARKET_REF, saveDraft } from '@/pages/p2p/offerDraft'
import { usdtFmt } from '@/pages/p2p/shared'
import { OfferProgress } from './CreateOffer'
import { MDetails, mBtn } from './shared'

const METHODS = ['Bank transfer', 'Opay', 'Kuda', 'Mobile money', 'Wise']
const WINDOWS = [15, 30, 45, 60]
const SPREAD = 0.02

export default function MOfferRates() {
  useTitle('Pricing')
  const nav = useNavigate()
  const usdt = useApp((s) => s.wallet.usdt)
  const publishOffer = useApp((s) => s.publishOffer)
  const [d, setD] = useState(() => ({ ...loadDraft(), rateMode: 'fixed' as const }))
  const [min, setMin] = useState(formatInputAmount(String(d.min)))
  const [max, setMax] = useState(formatInputAmount(String(d.max)))
  const [avail, setAvail] = useState(formatInputAmount(String(Math.min(d.available, usdt))))
  const [moreMethods, setMoreMethods] = useState(false)
  const [winOpen, setWinOpen] = useState(false)
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const lo = MARKET_REF * (1 - SPREAD), hi = MARKET_REF * (1 + SPREAD)
  const rate = Math.min(hi, Math.max(lo, d.rate))
  const diff = ((rate - MARKET_REF) / MARKET_REF) * 100
  const pct = ((rate - lo) / (hi - lo)) * 100
  const draft = { ...d, rate, min: parseAmount(min), max: parseAmount(max), available: parseAmount(avail) }
  const selling = d.side === 'sell'
  const err = useMemo(() => {
    if (draft.min < 5000) return 'Minimum order is at least ₦5,000'
    if (draft.max <= draft.min) return 'Maximum must be above the minimum'
    if (draft.available <= 0) return 'Enter how much to allocate'
    if (selling && draft.available > usdt) return `You only hold ${usdtFmt(usdt)} USDT`
    if (!draft.methods.length) return 'Choose at least one payment method'
    return ''
  }, [draft.min, draft.max, draft.available, draft.methods.length, selling, usdt])

  const toggle = (k: string) => setD((x) => ({ ...x, methods: x.methods.includes(k) ? x.methods.filter((y) => y !== k) : x.methods.length >= 3 ? (toast('Up to 3 methods', { description: 'Remove one to add another.' }), x.methods) : [...x.methods, k] }))
  const shown = METHODS.slice(0, 3)
  const extra = METHODS.filter((k) => !shown.includes(k))
  const extraOn = extra.filter((k) => d.methods.includes(k))

  const publish = async () => {
    setBusy(true)
    await sleep(1100)
    publishOffer({ side: d.side, asset: d.asset, rate: Math.round(rate * 100) / 100, min: draft.min, max: draft.max, available: draft.available, methods: draft.methods, window: d.window })
    clearDraft(); setBusy(false); setReview(false); setDone(true)
  }

  return (
    <div>
      <MHeader back={() => { saveDraft(draft); nav('/p2p/offers/new') }} title="Pricing" />
      <OfferProgress step={1} label="Rate and limits" />

      <div className="rounded-[18px] border border-line bg-surface p-4">
        <div className="flex items-start justify-between gap-2">
          <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Your rate</p><p className="mt-1 font-display text-[28px] leading-none font-bold tracking-[-0.02em] num">{ngn(rate)}</p></div>
          <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', diff >= 0 ? 'bg-green/15 text-green' : 'bg-red/15 text-red')}>
            {diff >= 0 ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}{diff >= 0 ? '+' : ''}{diff.toFixed(1)}% vs market
          </span>
        </div>
        <div className="relative mt-5 h-5">
          <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 overflow-hidden rounded-full bg-surface-3"><div className="h-full rounded-full bg-gold" style={{ width: `${pct}%` }} /></div>
          <span className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold bg-white shadow" style={{ left: `${pct}%` }} />
          <input type="range" aria-label="Rate" min={lo} max={hi} step={0.25} value={rate} onChange={(e) => setD((x) => ({ ...x, rate: Number(e.target.value) }))} className="absolute inset-0 w-full cursor-pointer opacity-0" />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-ink-3"><span>-2%</span><span>Market</span><span>+2%</span></div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {([['Min order', min, setMin], ['Max order', max, setMax]] as const).map(([l, v, set]) => (
          <label key={l} className="rounded-[14px] border border-line bg-surface px-3.5 py-3 focus-within:border-gold/70">
            <span className="block text-xs text-ink-3">{l}</span>
            <span className="mt-1 flex items-baseline font-display text-[17px] font-bold"><span>₦</span><input inputMode="numeric" value={v} onChange={(e) => set(formatInputAmount(e.target.value))} className="w-full min-w-0 bg-transparent outline-none num" /></span>
          </label>
        ))}
      </div>
      <label className="mt-2.5 flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 focus-within:border-gold/70">
        <span className="flex-1 text-xs text-ink-3">{selling ? 'Amount to sell' : 'Amount to buy'}<span className="block text-[11px]">{selling ? `${usdtFmt(usdt)} ${d.asset} in your wallet` : 'Total you want to buy'}</span></span>
        <input inputMode="decimal" value={avail} onChange={(e) => setAvail(formatInputAmount(e.target.value))} className="w-28 min-w-0 bg-transparent text-right font-display text-[17px] font-bold outline-none num" />
        <span className="text-xs font-semibold text-ink-3">{d.asset}</span>
      </label>

      <p className="mt-5 mb-2 text-[13px] text-ink-2">Payment methods you accept</p>
      <div className="flex flex-wrap gap-2">
        {shown.map((k) => {
          const on = d.methods.includes(k)
          return (
            <button key={k} type="button" onClick={() => toggle(k)} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors', on ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>
              {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}{k}
            </button>
          )
        })}
        <button type="button" onClick={() => setMoreMethods(true)} className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium', extraOn.length ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>
          {extraOn.length ? <><Check className="size-3.5" />{extraOn.join(', ')}</> : <><Plus className="size-3.5" />{extra.length}</>}
        </button>
      </div>

      <button type="button" onClick={() => setWinOpen(true)} className="mt-4 flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3.5 text-left">
        <span className="flex-1"><span className="block text-[15px] font-semibold">Payment window</span><span className="block text-xs text-ink-3">Time the buyer has to pay</span></span>
        <span className="font-semibold text-gold">{d.window} min</span><ChevronDown className="size-4 text-ink-3" />
      </button>
      {err && <p className="mt-3 text-center text-xs text-red">{err}</p>}

      <MBottomAction>
        <button type="button" disabled={!!err} className={mBtn.gold} onClick={() => setReview(true)}><ArrowRight className="size-[18px]" />Review and publish</button>
      </MBottomAction>

      <MSheet open={moreMethods} onClose={() => setMoreMethods(false)} title="More payment methods">
        <div className="space-y-2">
          {extra.map((k) => {
            const on = d.methods.includes(k)
            return <button key={k} type="button" onClick={() => toggle(k)} className={cn('flex w-full items-center justify-between rounded-[14px] border px-4 py-3.5 text-[15px] font-medium', on ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}>{k}{on && <Check className="size-4 text-gold" />}</button>
          })}
        </div>
        <p className="mt-3 text-xs text-ink-3">Up to 3 methods per offer.</p>
      </MSheet>
      <MSheet open={winOpen} onClose={() => setWinOpen(false)} title="Payment window">
        <div className="grid grid-cols-4 gap-2">
          {WINDOWS.map((w) => <button key={w} type="button" onClick={() => { setD((x) => ({ ...x, window: w })); setWinOpen(false) }} className={cn('h-12 rounded-[12px] border text-sm font-semibold', d.window === w ? 'border-gold bg-gold/[0.1] text-gold' : 'border-line bg-surface-2')}>{w} min</button>)}
        </div>
      </MSheet>

      <MSheet open={review} onClose={() => !busy && setReview(false)} title="Review your offer">
        <MDetails rows={[
          ['Type', `${selling ? 'Sell' : 'Buy'} ${d.asset}`],
          ['Rate', `${ngn(rate)} / ${d.asset}`, 'text-gold'],
          ['Limits', `${ngn(draft.min, 0)} – ${ngn(draft.max, 0)}`],
          [selling ? 'Allocated' : 'Buying up to', `${usdtFmt(draft.available)} ${d.asset}`],
          ['Methods', draft.methods.join(', ')],
          ['Payment window', `${d.window} minutes`],
        ]} />
        <p className="mt-3 text-xs leading-relaxed text-ink-3">{selling ? 'Nothing leaves your wallet now. Each order reserves only its own amount in escrow.' : 'Sellers must reserve their crypto before you are asked to pay.'}</p>
        <button type="button" disabled={busy} className={cn(mBtn.gold, 'mt-5 w-full flex-none')} onClick={publish}>{busy ? <Loader2 className="size-[18px] animate-spin" /> : <Check className="size-[18px]" />}{busy ? 'Publishing…' : 'Publish offer'}</button>
      </MSheet>

      <AnimatePresence>
        {done && (
          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-bg/95 px-8 text-center backdrop-blur-md">
            <m.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 280, damping: 16 }} className="grid size-24 place-items-center rounded-full border-2 border-green/60 bg-green/10 text-green shadow-[0_0_70px_-8px_#24c78a77]"><CircleCheck className="size-10" /></m.span>
            <p className="mt-7 font-display text-[24px] font-bold">Your offer is live</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">We'll notify you the moment a buyer opens an order and your {d.asset} is reserved.</p>
            <div className="mt-8 flex w-full max-w-[340px] flex-col gap-2.5 [&>button]:flex-none">
              <button type="button" className={mBtn.gold} onClick={() => nav('/p2p/orders', { replace: true })}><ListChecks className="size-[18px]" />Go to my orders</button>
              <button type="button" className={mBtn.ghost} onClick={() => nav('/p2p', { replace: true })}>Back to market</button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

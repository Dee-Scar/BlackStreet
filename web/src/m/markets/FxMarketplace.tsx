import { useEffect, useMemo, useState } from 'react'
import { m } from 'motion/react'
import { ArrowLeftRight, ArrowUpDown, Check, ChevronDown, Clock, Loader2, Send, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, Verified } from '@/components/ui'
import { MHeader, MIconBtn, MSection, MSheet } from '@/components/mobile'
import { ccy, currencies, fxMerchants, useFx, type Ccy, type Enquiry } from '@/data/markets'
import { cn, formatInputAmount, mmss, parseAmount, sleep } from '@/lib/utils'
import { mBtn } from '@/m/p2p/shared'

const CORRIDORS: [Ccy, Ccy, number, number][] = [['NGN', 'GHS', 12, 0.4], ['NGN', 'KES', 8, -0.2], ['NGN', 'USD', 24, 0.1], ['GHS', 'NGN', 9, 0.6], ['GBP', 'NGN', 15, 0.3]]
const fmtRate = (r: number) => (r >= 100 ? r.toFixed(2) : r >= 1 ? r.toFixed(4) : r >= 0.01 ? r.toFixed(5) : r.toFixed(6))
const sym = (c: string) => (c === 'GHS' ? 'GH₵' : ccy(c).s)

export default function MFxMarketplace() {
  useTitle('BlackStreet FX')
  const add = useFx((s) => s.add)
  const patch = useFx((s) => s.patch)
  const enquiries = useFx((s) => s.enquiries)
  const [from, setFrom] = useState<Ccy>('NGN')
  const [to, setTo] = useState<Ccy>('GHS')
  const [amount, setAmount] = useState('1,612,500')
  const [pick, setPick] = useState<'from' | 'to' | null>(null)
  const [filters, setFilters] = useState(false)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [fast, setFast] = useState(false)
  const [lockUntil, setLockUntil] = useState(() => Date.now() + 5 * 60_000)
  const [left, setLeft] = useState(300)
  const [enq, setEnq] = useState<(typeof fxMerchants)[number] & { rate: number } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { setLockUntil(Date.now() + 5 * 60_000) }, [from, to])
  useEffect(() => {
    const t = setInterval(() => { const l = Math.max(0, Math.round((lockUntil - Date.now()) / 1000)); setLeft(l); if (!l) setLockUntil(Date.now() + 5 * 60_000) }, 500)
    return () => clearInterval(t)
  }, [lockUntil])

  const mid = ccy(from).ngn / ccy(to).ngn
  const amt = parseAmount(amount)
  const recv = amt * mid
  const desks = useMemo(() => {
    let l = fxMerchants.map((x) => ({ ...x, rate: mid * (1 - x.spread) }))
    if (verifiedOnly) l = l.filter((x) => x.verified)
    if (fast) l = l.filter((x) => x.eta <= 12)
    return l.sort((a, b) => b.rate - a.rate)
  }, [mid, verifiedOnly, fast])
  const swap = () => { setFrom(to); setTo(from); setAmount(formatInputAmount(recv.toFixed(2))) }
  const choose = (c: Ccy) => {
    if (pick === 'from') { if (c === to) setTo(from); setFrom(c) } else { if (c === from) setFrom(to); setTo(c) }
    setPick(null)
  }
  const send = async () => {
    if (!enq) return
    setBusy(true); await sleep(900)
    const e: Enquiry = { id: `BS-FX-${Math.floor(Math.random() * 9000 + 1000)}-${Math.floor(Math.random() * 9000 + 1000)}`, from, to, amount: amt, recv: amt * enq.rate, merchant: enq.name, status: 'awaiting', at: Date.now() }
    add(e); setBusy(false)
    toast.success('Enquiry sent', { description: `${enq.name} usually quotes within ${enq.eta} minutes.` })
    const name = enq.name
    setEnq(null)
    setTimeout(() => { patch(e.id, { status: 'quoted' }); toast(`${name} sent a quote`, { description: `${from} → ${to}` }) }, 7000)
  }

  const CcyBtn = ({ c, which }: { c: Ccy; which: 'from' | 'to' }) => (
    <button type="button" onClick={() => setPick(which)} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-surface-3 px-3.5 text-[13px] font-semibold">{c}<ChevronDown className="size-3.5 text-ink-3" /></button>
  )

  return (
    <div>
      <MHeader back="/marketplace" title="BlackStreet FX" right={<MIconBtn icon={SlidersHorizontal} label="Filters" dot={verifiedOnly || fast} className="border-0 bg-transparent" onClick={() => setFilters(true)} />} />

      <div className="rounded-[20px] border border-gold/25 bg-[linear-gradient(160deg,#d5ad621c,#d5ad6205_60%)] p-3">
        <div className="rounded-[14px] bg-surface/80 px-4 py-3">
          <p className="text-xs text-ink-3">You send</p>
          <div className="mt-1 flex items-center gap-2">
            <span className="font-display text-[24px] font-bold text-ink-3">{sym(from)}</span>
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} className="min-w-0 flex-1 bg-transparent font-display text-[24px] font-bold outline-none num" aria-label="Amount to send" />
            <CcyBtn c={from} which="from" />
          </div>
        </div>
        <div className="relative z-10 -my-2.5 flex justify-center"><button type="button" onClick={swap} aria-label="Swap currencies" className="grid size-9 place-items-center rounded-full border border-line-strong bg-bg text-gold transition-transform active:rotate-180"><ArrowUpDown className="size-4" /></button></div>
        <div className="rounded-[14px] bg-surface/80 px-4 py-3">
          <p className="text-xs text-ink-3">They receive</p>
          <div className="mt-1 flex items-center gap-2">
            <m.p key={recv.toFixed(2)} initial={{ opacity: 0.5 }} animate={{ opacity: 1 }} className="min-w-0 flex-1 truncate font-display text-[24px] font-bold num">{sym(to)}{recv.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</m.p>
            <CcyBtn c={to} which="to" />
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between px-1 text-xs">
          <span className="font-mono text-ink-3">1 {from} = {fmtRate(mid)} {to}</span>
          <span className="font-semibold text-gold">Locked {mmss(left)}</span>
        </div>
      </div>

      <MSection title="Best corridors" action="All" onAction={() => setPick('to')}>
        <div className="space-y-2.5">
          {CORRIDORS.slice(0, 4).map(([f, t, n, ch]) => (
            <button key={f + t} type="button" onClick={() => { setFrom(f); setTo(t) }} className={cn('flex w-full items-center gap-3 rounded-[14px] border bg-surface px-3.5 py-3 text-left active:bg-surface-2', from === f && to === t ? 'border-gold/60' : 'border-line')}>
              <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-gold"><ArrowLeftRight className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{f} → {t}</span><span className="block text-xs text-ink-3">{n} desks quoting</span></span>
              <span className="text-right"><span className="block font-mono text-[15px] font-semibold">{fmtRate(ccy(f).ngn / ccy(t).ngn)}</span><span className={cn('block font-mono text-xs', ch >= 0 ? 'text-green' : 'text-red')}>{ch >= 0 ? '+' : ''}{ch}%</span></span>
            </button>
          ))}
        </div>
      </MSection>

      <MSection title={`Desks for ${from} → ${to}`}>
        <div className="space-y-2.5">
          {desks.map((d, i) => (
            <div key={d.id} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
              <Avatar name={d.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-semibold"><span className="truncate">{d.name}</span>{d.verified && <Verified compact />}</p>
                <p className="flex items-center gap-1 text-xs text-ink-3"><Clock className="size-3" />~{d.eta} min · {(d.rate * amt).toLocaleString(undefined, { maximumFractionDigits: 0 })} {to}{i === 0 && <span className="ml-1 font-semibold text-green">Best</span>}</p>
              </div>
              <button type="button" onClick={() => setEnq(d)} className="h-9 rounded-[10px] bg-gold px-3.5 text-[13px] font-semibold text-on-gold active:scale-95">Enquire</button>
            </div>
          ))}
        </div>
      </MSection>

      {enquiries.length > 0 && (
        <MSection title="Your enquiries">
          <div className="space-y-2">
            {enquiries.slice(0, 3).map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-[14px] border border-line bg-surface px-3.5 py-3 text-sm">
                <div className="min-w-0"><p className="font-semibold">{e.from} → {e.to} · {e.amount.toLocaleString()}</p><p className="truncate text-xs text-ink-3">{e.merchant}</p></div>
                <span className={cn('text-xs font-semibold capitalize', e.status === 'completed' ? 'text-green' : e.status === 'quoted' ? 'text-gold' : e.status === 'awaiting' ? 'text-amber' : 'text-ink-3')}>{e.status}</span>
              </div>
            ))}
          </div>
        </MSection>
      )}

      <MSheet open={!!pick} onClose={() => setPick(null)} title={pick === 'from' ? 'Send currency' : 'Receive currency'}>
        <div className="space-y-2">
          {currencies.map((c) => {
            const on = (pick === 'from' ? from : to) === c.c
            return <button key={c.c} type="button" onClick={() => choose(c.c)} className={cn('flex w-full items-center gap-3 rounded-[14px] border px-4 py-3 text-left', on ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}><span className="w-10 font-display font-bold">{c.c}</span><span className="flex-1 text-sm text-ink-2">{c.n}</span>{on && <Check className="size-4 text-gold" />}</button>
          })}
        </div>
      </MSheet>
      <MSheet open={filters} onClose={() => setFilters(false)} title="Filter desks">
        {([['Verified desks only', verifiedOnly, setVerifiedOnly], ['Quotes within 12 min', fast, setFast]] as const).map(([l, v, set]) => (
          <button key={l} type="button" onClick={() => set(!v)} className="mb-2 flex w-full items-center justify-between rounded-[12px] border border-line bg-surface-2 px-4 py-3.5 text-[15px] font-medium">{l}<span className={cn('grid size-5 place-items-center rounded-[6px] border', v ? 'border-gold bg-gold text-on-gold' : 'border-line-strong')}>{v && <Check className="size-3.5" strokeWidth={3} />}</span></button>
        ))}
      </MSheet>
      <MSheet open={!!enq} onClose={() => !busy && setEnq(null)} title={`Enquire with ${enq?.name ?? ''}`}>
        {enq && (
          <>
            <div className="rounded-[14px] bg-surface-2 p-4 text-sm">
              <div className="flex justify-between"><span className="text-ink-3">You send</span><span className="font-semibold">{sym(from)}{amt.toLocaleString()}</span></div>
              <div className="mt-2 flex justify-between"><span className="text-ink-3">Indicative</span><span className="font-semibold text-gold">{sym(to)}{(amt * enq.rate).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span></div>
              <div className="mt-2 flex justify-between"><span className="text-ink-3">Usually quotes in</span><span className="font-semibold">~{enq.eta} min</span></div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-3">The desk replies with a firm quote. Nothing is charged until you accept it.</p>
            <button type="button" disabled={busy || !amt} onClick={send} className={cn(mBtn.gold, 'mt-4 w-full flex-none')}>{busy ? <Loader2 className="size-[18px] animate-spin" /> : <Send className="size-[18px]" />}{busy ? 'Sending…' : 'Send enquiry'}</button>
          </>
        )}
      </MSheet>
    </div>
  )
}

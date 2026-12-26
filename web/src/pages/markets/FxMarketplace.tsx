import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowLeftRight, Info, Search, TrendingUp, Landmark, ChevronDown, CircleCheck, Clock, XCircle, MessageSquareQuote, Send, Check, FileQuestion, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, Badge, Button, Empty, Modal, Row, Segmented, Textarea, Verified, type Tone } from '@/components/ui'
import { Shine } from '@/components/fx'
import { ccy, currencies, fxMerchants, useFx, type Ccy, type Enquiry } from '@/data/markets'
import { cn, formatInputAmount, parseAmount, sleep } from '@/lib/utils'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const hist = [1592, 1598, 1590, 1604, 1601, 1607, 1612.5]
const fmtC = (c: string, n: number, dp = 2) => `${ccy(c).s}${n.toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp })}`
const stMeta: Record<Enquiry['status'], { l: string; t: Tone; I: typeof Clock }> = {
  completed: { l: 'Completed', t: 'green', I: CircleCheck }, awaiting: { l: 'Awaiting quote', t: 'amber', I: Clock }, quoted: { l: 'Quote ready', t: 'blue', I: MessageSquareQuote }, expired: { l: 'Expired', t: 'red', I: XCircle },
}

function CcyPick({ value, onChange, exclude }: { value: Ccy; onChange: (c: Ccy) => void; exclude: Ccy }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} onBlur={() => setTimeout(() => setOpen(false), 150)} className="flex items-center gap-2 rounded-full bg-surface-3 px-3 py-1.5 text-sm font-semibold hover:bg-[#2e2e2e]">
        <span className="text-xs text-ink-3">{ccy(value).s}</span>{value}<ChevronDown className="size-3.5 text-ink-3" />
      </button>
      <AnimatePresence>{open && (
        <m.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute top-full right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-[12px] border border-line-strong bg-surface-2 py-1 shadow-2xl">
          {currencies.filter((c) => c.c !== exclude).map((c) => <button key={c.c} onMouseDown={() => onChange(c.c)} className={cn('flex w-full items-center justify-between px-4 py-2 text-sm hover:bg-surface-3', c.c === value && 'text-gold')}><span>{c.c}</span><span className="text-xs text-ink-3">{c.n}</span></button>)}
        </m.div>
      )}</AnimatePresence>
    </div>
  )
}

export default function FxMarketplace() {
  useTitle('BlackStreet FX', 'Compare indicative rates from verified merchants')
  const { enquiries, add, patch } = useFx()
  const [mode, setMode] = useState<'buy' | 'sell'>('buy')
  const nav = useNavigate()
  const [from, setFrom] = useState<Ccy>('USD')
  const [to, setTo] = useState<Ccy>('NGN')
  const [amount, setAmount] = useState('5,000.00')
  const [sort, setSort] = useState<'Best rate' | 'Fastest'>('Best rate')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [fast, setFast] = useState(false)
  const [searched, setSearched] = useState(true)
  const [ago, setAgo] = useState(14)
  const [enq, setEnq] = useState<((typeof fxMerchants)[number] & { rate: number }) | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [view, setView] = useState<Enquiry | null>(null)
  const [hist2, setHist2] = useState(false)

  useEffect(() => { const t = setInterval(() => setAgo((a) => (a >= 30 ? 0 : a + 1)), 1000); return () => clearInterval(t) }, [])
  const mid = ccy(from).ngn / ccy(to).ngn
  const amt = parseAmount(amount)
  const pair = `${from} → ${to}`
  const offers = useMemo(() => {
    let l = fxMerchants.map((mm) => ({ ...mm, rate: mid * (1 - mm.spread) }))
    if (verifiedOnly) l = l.filter((x) => x.verified)
    if (fast) l = l.filter((x) => x.eta <= 12)
    return l.sort((a, b) => (sort === 'Best rate' ? b.rate - a.rate : a.eta - b.eta))
  }, [mid, verifiedOnly, fast, sort])
  const dp = mid > 100 ? 2 : 4

  const swap = () => { setFrom(to); setTo(from); setMode((m2) => (m2 === 'buy' ? 'sell' : 'buy')) }
  const send = async () => {
    if (!enq) return
    setBusy(true); await sleep(900)
    const e: Enquiry = { id: `BS-FX-${Math.floor(Math.random() * 9000 + 1000)}-${Math.floor(Math.random() * 9000 + 1000)}`, from, to, amount: amt, recv: amt * enq.rate, merchant: enq.name, status: 'awaiting', at: Date.now() }
    add(e); setBusy(false); setEnq(null); setNote('')
    toast.success('Enquiry sent', { description: `${enq.name} usually quotes within ${enq.eta} minutes.` })
    setTimeout(() => { patch(e.id, { status: 'quoted' }); toast(`${enq.name} sent a quote`, { description: `${pair} · tap the enquiry to review.` }) }, 7000)
  }

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_400px] gap-6">
      <div className="space-y-6">
        <section className="card relative overflow-hidden p-6">
          <div aria-hidden className="pointer-events-none absolute -top-20 -left-10 size-72 rounded-full bg-gold/10 blur-3xl" />
          <Segmented id="fxmode" value={mode} onChange={(v) => { if (v !== mode) swap() }} options={[{ value: 'buy', label: 'Buy currency' }, { value: 'sell', label: 'Sell currency' }]} className="mb-5" />
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-3">
            <div><p className="mb-2 text-[13px] text-ink-2">You send</p>
              <div className="flex h-[60px] items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4 focus-within:border-gold"><input value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-display text-2xl font-semibold outline-none num" /><CcyPick value={from} onChange={setFrom} exclude={to} /></div></div>
            <m.button whileTap={{ rotate: 180 }} onClick={swap} className="mb-2 grid size-11 place-items-center rounded-[10px] border border-line bg-surface-2 text-gold hover:border-gold" aria-label="Swap currencies"><ArrowLeftRight className="size-4" /></m.button>
            <div><p className="mb-2 text-[13px] text-ink-2">You receive (indicative)</p>
              <div className="flex h-[60px] items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4"><m.span key={`${amt}${from}${to}`} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className="min-w-0 flex-1 truncate font-display text-2xl font-semibold num">{(amt * mid).toLocaleString(undefined, { maximumFractionDigits: dp })}</m.span><CcyPick value={to} onChange={setTo} exclude={from} /></div></div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-ink-3"><Info className="size-3.5" />Indicative mid-market rate 1 {from} = {fmtC(to, mid, dp)} · updated {ago} seconds ago. Merchants quote their own final rate.</p>
          <Button block size="lg" icon={Search} className="group mt-5" disabled={!amt} onClick={() => { setSearched(false); setTimeout(() => setSearched(true), 450) }}>Find matching offers<Shine /></Button>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between">
            <div><h2 className="font-display text-xl font-semibold">Available offers</h2><p className="text-[13px] text-ink-3">{offers.length * 7 - 1} verified merchants quoting {pair} right now</p></div>
            <div className="flex gap-2">
              <button onClick={() => setSort((s) => (s === 'Best rate' ? 'Fastest' : 'Best rate'))} className="flex h-9 items-center gap-1.5 rounded-full border border-gold/70 px-4 text-[13px] text-gold">{sort}<ChevronDown className="size-3.5" /></button>
              <button onClick={() => setVerifiedOnly((v) => !v)} className={cn('h-9 rounded-full border px-4 text-[13px]', verifiedOnly ? 'border-gold/70 bg-gold/[0.08] text-gold' : 'border-line text-ink-2')}>Verified only</button>
              <button onClick={() => setFast((v) => !v)} className={cn('h-9 rounded-full border px-4 text-[13px]', fast ? 'border-gold/70 bg-gold/[0.08] text-gold' : 'border-line text-ink-2')}>Fast settle</button>
            </div>
          </div>
          <div className="space-y-3">
            {!searched ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-[74px] rounded-[16px]" />) : offers.length === 0 ? <div className="card"><Empty icon={FileQuestion} title="No merchants match these filters" /></div> : (
              <AnimatePresence mode="popLayout">
                {offers.map((o, i) => (
                  <m.div layout key={o.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }} exit={{ opacity: 0 }}
                    className={cn('card flex items-center gap-4 px-5 py-4 transition-colors hover:border-line-strong', i === 0 && sort === 'Best rate' && 'border-gold/70 bg-gold/[0.04]')}>
                    <Avatar name={o.name} size={40} />
                    <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[15px] font-semibold">{o.name}{o.verified && <Verified />}</p><p className="text-xs text-ink-3">{o.trades.toLocaleString()} trades · {o.completion}% completion · ~{o.eta} min</p></div>
                    <div className="text-right"><p className={cn('text-[11px]', i === 0 && sort === 'Best rate' ? 'text-gold' : 'text-ink-3')}>{i === 0 && sort === 'Best rate' ? 'Best indicative rate' : 'Indicative rate'}</p><p className="font-display text-lg font-bold num">{fmtC(to, o.rate, dp)}</p></div>
                    <Button variant="ghost" size="sm" onClick={() => setEnq(o)}>Enquire</Button>
                    <Button icon={ShieldCheck} disabled={!amt || from === to || o.status === 'offline'} title={o.status === 'offline' ? 'Merchant is offline' : undefined} onClick={() => nav(`/fx/trade/${o.id}?from=${from}&to=${to}&amt=${amt}`)}>Trade</Button>
                  </m.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </section>
      </div>

      <div className="space-y-5">
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between border-b border-line px-5 py-4"><p className="font-display text-[17px] font-semibold">{from} / {to}</p><Badge tone="green" icon={TrendingUp}>+1.24%</Badge></header>
          <div className="p-5">
            <p className="font-display text-[34px] font-bold num">{fmtC(to, mid, dp)}</p>
            <p className="text-xs text-ink-3">Indicative mid-market rate · updated {ago}s ago</p>
            <div className="mt-6 flex h-[90px] items-end gap-2">
              {hist.map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <m.div className={cn('w-full rounded-[4px]', i === 6 ? 'bg-gold' : 'bg-surface-3 hover:bg-line-strong')} initial={{ height: 0 }} animate={{ height: `${((h - 1580) / 34) * 70 + 4}px` }} transition={{ delay: i * 0.06, type: 'spring', stiffness: 120, damping: 16 }} title={`₦${h}`} />
                  <span className="text-[10px] text-ink-3">{days[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
        <div className="rounded-[16px] border border-blue/60 bg-blue/[0.06] p-5">
          <p className="flex items-center gap-2 font-display font-semibold text-blue"><Landmark className="size-4" />How settlement works</p>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">BlackStreet lists indicative rates and introduces you to verified merchants. Currency conversion and settlement are carried out by the merchant or their licensed provider. BlackStreet does not hold customer balances.</p>
        </div>
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between border-b border-line px-5 py-4"><p className="font-display text-[17px] font-semibold">Your FX enquiries</p><button onClick={() => setHist2((v) => !v)} className="text-[13px] font-semibold text-gold">{hist2 ? 'Recent' : 'History'}</button></header>
          <div className="space-y-2.5 p-3">
            <AnimatePresence initial={false}>
              {enquiries.slice(0, hist2 ? 20 : 3).map((e) => {
                const s = stMeta[e.status]
                return (
                  <m.button layout key={e.id} onClick={() => setView(e)} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex w-full items-center gap-3 rounded-[12px] border border-line bg-surface-2 p-3.5 text-left hover:border-line-strong">
                    <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-ink-2"><ArrowLeftRight className="size-4" /></span>
                    <div className="flex-1"><p className="font-display font-semibold">{e.from} → {e.to}</p><p className="font-mono text-[10px] text-ink-3">{e.id}</p></div>
                    <div className="flex flex-col items-end gap-1"><p className="font-display font-semibold num">{fmtC(e.to, e.recv, 0)}</p><Badge tone={s.t} icon={s.I}>{s.l}</Badge></div>
                  </m.button>
                )
              })}
            </AnimatePresence>
          </div>
        </section>
      </div>

      <Modal open={!!enq} onClose={() => setEnq(null)}>
        {enq && (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Avatar name={enq.name} size={44} /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-lg font-semibold">{enq.name}{enq.verified && <Verified />}</p><p className="text-xs text-ink-3">Usually quotes within {enq.eta} minutes</p></div></div>
            <div className="mt-5 rounded-[12px] border border-line bg-surface-2 px-4 py-1">
              <Row label="You send" value={fmtC(from, amt)} /><Row label="Indicative rate" value={`1 ${from} = ${fmtC(to, enq.rate, dp)}`} /><Row label="You receive (est.)" value={fmtC(to, amt * enq.rate)} valueClass="text-green" />
            </div>
            <div className="mt-4"><Textarea label="Message to the merchant (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I can settle by bank transfer this afternoon." rows={3} /></div>
            <p className="mt-3 flex gap-2 text-xs text-ink-3"><Info className="size-3.5 shrink-0" />An enquiry is not a trade. The merchant replies with a firm quote you can accept or let expire.</p>
            <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setEnq(null)}>Cancel</Button><Button icon={Send} loading={busy} onClick={send}>Send enquiry</Button></div>
          </>
        )}
      </Modal>
      <Modal open={!!view} onClose={() => setView(null)}>
        {view && (() => {
          const live = enquiries.find((x) => x.id === view.id) ?? view
          const s = stMeta[live.status]
          return (
            <>
              <div className="flex items-center justify-between"><h3 className="font-display text-xl font-bold">{live.from} → {live.to}</h3><Badge tone={s.t} icon={s.I}>{s.l}</Badge></div>
              <p className="mt-1 font-mono text-xs text-ink-3">{live.id} · {live.merchant}</p>
              <div className="mt-5 rounded-[12px] border border-line bg-surface-2 px-4 py-1">
                <Row label="You send" value={fmtC(live.from, live.amount)} /><Row label={live.status === 'quoted' ? 'Firm quote' : 'You receive'} value={fmtC(live.to, live.recv)} valueClass="text-green" /><Row label="Merchant" value={live.merchant} />
              </div>
              {live.status === 'quoted' && <p className="mt-3 text-xs text-amber">This quote is valid for 15 minutes. Settlement happens directly with the merchant.</p>}
              {live.status === 'awaiting' && <p className="mt-3 text-xs text-ink-3">Waiting for {live.merchant} to reply with a firm quote.</p>}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={() => setView(null)}>Close</Button>
                {live.status === 'quoted' ? <Button icon={Check} onClick={() => { patch(live.id, { status: 'completed' }); setView(null); toast.success('Quote accepted', { description: `${live.merchant} will share settlement details in Messages.` }) }}>Accept quote</Button>
                  : live.status === 'awaiting' ? <Button variant="danger" onClick={() => { patch(live.id, { status: 'expired' }); setView(null); toast('Enquiry withdrawn') }}>Withdraw</Button>
                    : <Button onClick={() => { setFrom(live.from as Ccy); setTo(live.to as Ccy); setAmount(formatInputAmount(live.amount.toFixed(2))); setView(null) }}>Repeat</Button>}
              </div>
            </>
          )
        })()}
      </Modal>
    </div>
  )
}

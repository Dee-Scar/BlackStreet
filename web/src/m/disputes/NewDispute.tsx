import { useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowRight, BanknoteX, Calculator, Check, CircleAlert, FileCheck2, Image, Info, Loader2, Paperclip, Pencil, ShieldAlert, ShieldX, UserX, X, Clock4 } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { MBottomAction, MHeader } from '@/components/mobile'
import { sellerById } from '@/data/p2p'
import { cn, fmtTime, ngn, sleep } from '@/lib/utils'
import { buyerReasons, sellerReasons } from '@/pages/disputes/shared'
import { OfferProgress } from '@/m/p2p/CreateOffer'
import { MDetails, mBtn } from '@/m/p2p/shared'

type F = { name: string; size: string }
// Short phone labels for the desktop reasons (stored title stays the desktop one)
const SHORT: Record<string, { t: string; s: string; icon: typeof BanknoteX }> = {
  'DSP-01': { t: "Merchant hasn't released", s: 'I paid but no crypto arrived', icon: BanknoteX },
  'DSP-02': { t: 'Merchant is unresponsive', s: 'No reply inside the window', icon: Clock4 },
  'DSP-03': { t: 'Wrong amount received', s: "The amount doesn't match the order", icon: Calculator },
  'DSP-04': { t: 'Asked to pay off-platform', s: 'They requested a different account', icon: ShieldX },
  'DSP-05': { t: 'Suspected fraud', s: 'Something about this feels wrong', icon: CircleAlert },
  'DSP-11': { t: 'Payment not received', s: 'Buyer marked paid, nothing arrived', icon: BanknoteX },
  'DSP-12': { t: 'Partial payment', s: 'Less than the order total arrived', icon: Calculator },
  'DSP-13': { t: 'Third-party payment', s: "Sender name doesn't match the buyer", icon: UserX },
  'DSP-14': { t: 'Suspected fraud', s: 'Edited receipts or pressure to release', icon: ShieldAlert },
}
const kb = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`)

export default function MNewDispute() {
  const { orderId = '' } = useParams()
  const nav = useNavigate()
  const o = useApp((s) => s.orders.find((x) => x.id === orderId))
  const openDispute = useApp((s) => s.openDispute)
  const [step, setStep] = useState(0)
  const [reason, setReason] = useState(0)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<F[]>([])
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  useTitle('Raise dispute')
  if (!o) return <Navigate to="/p2p/orders" replace />
  if (o.status === 'disputed' && o.disputeId) return <Navigate to={`/disputes/${o.disputeId}`} replace />
  const p = sellerById(o.sellerId)
  const reasons = o.role === 'buyer' ? buyerReasons : sellerReasons
  const r = reasons[reason]!
  const sh = SHORT[r.code]!
  const cp = o.role === 'buyer' ? 'Merchant' : 'Buyer'
  const back = () => (step ? setStep(step - 1) : nav(-1))

  const submit = async () => {
    setBusy(true)
    await sleep(1200)
    const d = openDispute({ orderId: o.id, reason: r.title, description: text, evidence: files.map((f) => f.name) })
    toast.success('Dispute opened', { description: 'Escrow is frozen while a moderator reviews it.' })
    nav(`/disputes/${d.id}`, { replace: true })
  }

  return (
    <div>
      <MHeader back={back} title="Raise dispute" />
      <OfferProgress step={step} label={['Choose a reason', 'Evidence', 'Review'][step]!} />
      <AnimatePresence mode="wait">
        <m.div key={step} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.22 }}>
          {step === 0 && (
            <>
              <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
                <span className="grid size-10 place-items-center rounded-[10px] bg-red/15 text-red"><ShieldAlert className="size-[18px]" /></span>
                <div className="min-w-0"><p className="truncate text-[15px] font-semibold">Order #{o.id} · {ngn(o.ngn, 0)}</p><p className="truncate text-xs text-ink-3">with {p?.name} · opened {fmtTime(o.createdAt)}</p></div>
              </div>
              <p className="mt-4 mb-2 text-[13px] text-ink-2">What went wrong?</p>
              <div className="space-y-2.5" role="radiogroup">
                {reasons.map((x, i) => {
                  const s = SHORT[x.code]!
                  const on = reason === i
                  return (
                    <button key={x.code} type="button" role="radio" aria-checked={on} onClick={() => setReason(i)}
                      className={cn('flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left transition-colors', on ? 'border-red/70 bg-red/[0.06]' : 'border-line bg-surface')}>
                      <s.icon className={cn('size-5 shrink-0', on ? 'text-red' : 'text-ink-3')} />
                      <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{s.t}</span><span className="block truncate text-xs text-ink-3">{s.s}</span></span>
                      <span className={cn('grid size-5 place-items-center rounded-full border-2', on ? 'border-gold' : 'border-line-strong')}>{on && <span className="size-2.5 rounded-full bg-gold" />}</span>
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 flex gap-2.5 rounded-[14px] border border-gold/30 bg-gold/[0.07] p-3.5 text-xs leading-relaxed text-gold/90"><Info className="size-4 shrink-0" />Escrow stays frozen while we review. Neither side can move the funds.</div>
            </>
          )}

          {step === 1 && (
            <>
              <button type="button" onClick={() => setStep(0)} className="flex w-full items-center gap-2.5 rounded-[14px] border border-red/30 bg-red/[0.1] px-3.5 py-3 text-left text-sm font-semibold text-red">
                <sh.icon className="size-[18px]" /><span className="flex-1">{sh.t}</span><Pencil className="size-4" />
              </button>
              <p className="mt-4 mb-2 text-[13px] text-ink-2">What happened?</p>
              <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 600))} rows={5} placeholder={o.role === 'buyer' ? `e.g. I sent ${ngn(o.ngn, 0)} at ${fmtTime(o.paidAt ?? o.createdAt)} and it cleared, but the USDT hasn't been released.` : 'e.g. The buyer marked paid but nothing has arrived in my account.'}
                className="w-full resize-none rounded-[14px] border border-line bg-surface p-3.5 text-[14px] leading-relaxed outline-none placeholder:text-ink-3 focus:border-gold/70" />
              <div className="mt-1.5 flex justify-between text-xs text-ink-3"><span>Be specific — it speeds up review</span><span className="font-mono">{text.length} / 600</span></div>
              <p className="mt-4 mb-2 text-[13px] text-ink-2">Evidence</p>
              <div className="space-y-2">
                <AnimatePresence initial={false}>
                  {files.map((f) => {
                    const img = /\.(png|jpe?g|webp|heic)$/i.test(f.name)
                    return (
                      <m.div key={f.name} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
                        <span className="grid size-10 place-items-center rounded-[10px] bg-green/15 text-green">{img ? <Image className="size-[18px]" /> : <FileCheck2 className="size-[18px]" />}</span>
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{f.name}</p><p className="text-xs text-ink-3">{f.size} · uploaded</p></div>
                        <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles((x) => x.filter((y) => y.name !== f.name))} className="grid size-8 place-items-center text-ink-3"><X className="size-4" /></button>
                      </m.div>
                    )
                  })}
                </AnimatePresence>
              </div>
              <input ref={file} type="file" multiple hidden accept="image/*,.pdf" onChange={(e) => { const n = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: kb(f.size) })); setFiles((x) => [...x, ...n.filter((f) => !x.some((y) => y.name === f.name))]); e.target.value = '' }} />
              <button type="button" onClick={() => file.current?.click()} className="mt-2.5 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-line-strong text-sm font-medium text-gold"><Paperclip className="size-4" />Add receipt or screenshot</button>
            </>
          )}

          {step === 2 && (
            <>
              <MDetails rows={[
                ['Order', o.id, 'font-mono'],
                [cp, p?.name ?? '—'],
                ['Reason', sh.t, 'text-red'],
                ['Amount in escrow', `${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`],
                [o.role === 'buyer' ? 'You transferred' : 'Buyer claims', ngn(o.ngn)],
                ['Evidence', `${files.length} file${files.length === 1 ? '' : 's'}`],
              ]} />
              <div className="mt-3 rounded-[14px] border border-line bg-surface p-3.5"><p className="text-xs text-ink-3">Your statement</p><p className="mt-1 text-sm leading-relaxed">{text}</p></div>
              <button type="button" onClick={() => setAgree((v) => !v)} className="mt-4 flex w-full items-start gap-3 text-left text-[13px] text-ink-2">
                <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-[6px] border', agree ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface-3')}>{agree && <Check className="size-3.5" strokeWidth={3} />}</span>
                I confirm this is accurate. False disputes can lead to account restrictions.
              </button>
            </>
          )}
        </m.div>
      </AnimatePresence>

      <MBottomAction>
        {step === 0 && <button type="button" className={mBtn.gold} onClick={() => setStep(1)}><ArrowRight className="size-[18px]" />Continue</button>}
        {step === 1 && <button type="button" disabled={text.trim().length < 20} className={mBtn.gold} onClick={() => setStep(2)}><ArrowRight className="size-[18px]" />{text.trim().length < 20 ? 'Describe what happened' : 'Review dispute'}</button>}
        {step === 2 && <button type="button" disabled={!agree || busy} className={cn(mBtn.gold, 'bg-red text-white')} onClick={submit}>{busy ? <Loader2 className="size-[18px] animate-spin" /> : <ShieldAlert className="size-[18px]" />}{busy ? 'Submitting…' : 'Submit dispute'}</button>}
      </MBottomAction>
    </div>
  )
}

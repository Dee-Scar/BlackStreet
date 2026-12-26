import { useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { Check, CircleCheck, Clock, Copy, Download, Eye, FileCheck2, Hourglass, Lock, MessageCircle, ShieldAlert, Star, TriangleAlert, Upload, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { BackLink, Button, Modal, Row } from '@/components/ui'
import { FX_PAY_MS, fxMerchantById } from '@/data/markets'
import { fxFmt, useFxTrades } from '@/store/fxTrades'
import { cn, copy, fmtTime, mmss } from '@/lib/utils'
import { rateLabel } from '@/m/markets/FxReview'
import { RELEASE_WINDOW_MS, fxReceipt, payee, useFxClock } from '@/m/markets/FxOrder'

type St = 'done' | 'active' | 'todo'

/** 16.2 — FX · Escrow & settlement tracking */
export default function FxOrder() {
  const { id } = useParams()
  const nav = useNavigate()
  const t = useFxTrades((s) => s.trades.find((x) => x.id === id))
  const markSent = useFxTrades((s) => s.markSent)
  const dispute = useFxTrades((s) => s.dispute)
  const rate = useFxTrades((s) => s.rate)
  const now = useFxClock(t)
  const [proof, setProof] = useState(false)
  const [sure, setSure] = useState(false)
  const [file, setFile] = useState<{ name: string; kb: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const mc = t && fxMerchantById(t.desk)
  useTitle(t ? `Order ${t.id}` : 'FX order', t ? `${t.from} → ${t.to} · ${fxFmt(t.from, t.amount)} · escrow protected` : undefined)
  if (!t || !mc) return <Navigate to="/fx" replace />

  const send = fxFmt(t.from, t.amount, 2)
  const got = fxFmt(t.to, t.recv, 2)
  const gotShort = fxFmt(t.to, t.recv, t.recv >= 1000 ? 0 : 2)
  const payLeft = Math.max(0, Math.round((t.createdAt + FX_PAY_MS - now) / 1000))
  const relLeft = Math.max(0, Math.round(((t.sentAt ?? now) + RELEASE_WINDOW_MS - now) / 1000))
  const s = t.status
  const head = {
    reserved: { I: Clock, tone: 'gold', title: `Send ${send} to ${mc.name}`, body: `${gotShort} is reserved in escrow. Pay within the window or escrow returns it to the merchant.`, pill: `${mmss(payLeft)} left` },
    sent: { I: Hourglass, tone: 'blue', title: `${t.from} sent — awaiting merchant release`, body: `${mc.name} is confirming your ${t.from === 'NGN' ? 'transfer' : 'SWIFT transfer'}. Escrow still holds ${gotShort}.`, pill: `${mmss(relLeft)} left` },
    released: { I: CircleCheck, tone: 'green', title: `${gotShort} released`, body: t.to === 'NGN' ? 'Escrow completed. The naira is in your wallet.' : `Escrow completed. ${mc.name} paid ${gotShort} to your account.`, pill: 'Completed' },
    disputed: { I: ShieldAlert, tone: 'red', title: 'Dispute under review', body: `A moderator is checking your proof. ${gotShort} stays locked until a decision.`, pill: 'Disputed' },
    cancelled: { I: Clock, tone: 'neutral', title: 'Order expired', body: `The payment window closed and escrow returned ${gotShort} to ${mc.name}.`, pill: 'Expired' },
  }[s]
  const toneCls: Record<string, string> = { gold: 'border-gold/60 bg-gold/10 text-gold', blue: 'border-blue/60 bg-blue/10 text-blue', green: 'border-green/60 bg-green/10 text-green', red: 'border-red/60 bg-red/10 text-red', neutral: 'border-line-strong bg-surface-3 text-ink-3' }
  const pillCls: Record<string, string> = { gold: 'bg-gold/15 text-gold', blue: 'bg-amber/15 text-amber', green: 'bg-green/15 text-green', red: 'bg-red/15 text-red', neutral: 'bg-surface-3 text-ink-3' }
  const steps: [string, string, St][] = [
    ['Rate locked', `${rateLabel(t.from, t.to, t.rate)} · today ${fmtTime(t.createdAt)}`, 'done'],
    [`Merchant ${t.to === 'NGN' ? 'naira' : t.to} reserved in escrow`, `${gotShort} held by authorised partner · ${fmtTime(t.createdAt)}`, 'done'],
    [`You send ${fxFmt(t.from, t.amount)}${t.from === 'NGN' ? '' : ' via SWIFT'}`, t.sentAt ? `Confirmation uploaded · ${fmtTime(t.sentAt)}` : s === 'cancelled' ? 'Window closed' : `Pending · ${mmss(payLeft)} remaining`, t.sentAt ? 'done' : s === 'reserved' ? 'active' : 'todo'],
    ['Merchant confirms and escrow releases', s === 'released' ? `Released · ${fmtTime(t.releasedAt ?? now)}` : s === 'sent' ? `In progress · ${mmss(relLeft)} remaining` : s === 'disputed' ? 'Paused for dispute' : 'Pending', s === 'released' ? 'done' : s === 'sent' ? 'active' : 'todo'],
  ]
  const bank = payee(mc, t.from)

  return (
    <div>
      <BackLink to="/fx">Back to FX</BackLink>
      <input ref={input} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile({ name: f.name, kb: Math.max(1, Math.round(f.size / 1024)) }) }} />
      <div className="split grid grid-cols-[minmax(0,1fr)_400px] gap-6">
        <div className="space-y-5">
          <section className="card p-7">
            <div className="flex items-start gap-4 border-b border-line pb-6">
              <m.span initial={{ scale: 0.7 }} animate={{ scale: 1 }} className={cn('grid size-14 shrink-0 place-items-center rounded-full border-2', toneCls[head.tone])}><head.I className="size-6" /></m.span>
              <div className="min-w-0 flex-1"><h2 className="font-display text-[22px] font-bold">{head.title}</h2><p className="mt-1 text-sm text-ink-3">{head.body}</p></div>
              <span className={cn('flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', pillCls[head.tone])}><Clock className="size-3.5" />{head.pill}</span>
            </div>
            <ol>
              {steps.map(([title, sub, st], i) => (
                <li key={title} className={cn('flex items-center gap-4 py-4', i > 0 && 'border-t border-line')}>
                  <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', st === 'done' ? 'bg-green/15 text-green' : st === 'active' ? (s === 'sent' ? 'bg-blue/15 text-blue' : 'bg-gold/15 text-gold') : 'bg-surface-3 text-ink-3')}>
                    {st === 'done' ? <Check className="size-4" strokeWidth={2.5} /> : st === 'active' ? <Hourglass className="size-4" /> : <span className="size-1.5 rounded-full bg-current" />}
                  </span>
                  <span className="min-w-0 flex-1"><span className={cn('block text-[15px] font-semibold', st === 'todo' && 'text-ink-3')}>{title}</span><span className="block text-xs text-ink-3">{sub}</span></span>
                  <span className="font-mono text-xs text-ink-3">0{i + 1}</span>
                </li>
              ))}
            </ol>
          </section>

          {s === 'reserved' && (
            <section className="card p-6">
              <h3 className="font-display text-[17px] font-semibold">Send {send} to</h3>
              <div className="mt-3 grid grid-cols-2 gap-x-6">
                {([['Bank', bank.name], ['Account number', bank.number], ['Account name', bank.holder], ['SWIFT', bank.swift], ['Reference', t.id.split('-').slice(0, 3).join('-')]] as const).map(([l, v]) => (
                  <button key={l} type="button" onClick={() => { copy(v.replace(/\s/g, '')); toast.success(`${l} copied`) }} className="flex items-center justify-between gap-3 border-b border-line py-3 text-left text-sm hover:text-gold">
                    <span className="text-ink-3">{l}</span><span className="flex items-center gap-2 font-mono font-medium">{v}<Copy className="size-3.5 text-gold" /></span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2.5 rounded-[12px] border border-red/30 bg-red/[0.07] px-4 py-3 text-[13px] text-red"><TriangleAlert className="size-4 shrink-0" />Always include the reference. Transfers without it take longer to match.</div>
              <Button className="mt-5" size="lg" icon={Check} onClick={() => setProof(true)}>I have sent {fxFmt(t.from, t.amount)}</Button>
            </section>
          )}

          {s === 'released' && (
            <section className="card flex items-center justify-between gap-6 p-6">
              <div><p className="font-display text-[16px] font-semibold">{t.rating ? 'Thanks for rating' : `How was ${mc.name}?`}</p><p className="text-xs text-ink-3">Ratings help other traders pick reliable desks.</p></div>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => { rate(t.id, n); toast.success('Rating saved') }} className="transition-transform hover:scale-110"><Star className={cn('size-7 text-gold', (t.rating ?? 0) >= n && 'fill-gold')} /></button>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="space-y-4">
          <section className="card px-5 pt-4 pb-2">
            <h3 className="border-b border-line pb-3 font-display text-[16px] font-semibold">Order details</h3>
            <Row label="You send" value={send} />
            <Row label="You receive" value={got} valueClass="text-green" />
            <Row label="Rate" value={rateLabel(t.from, t.to, t.rate)} valueClass="font-mono" />
            <Row label="Merchant" value={mc.name} />
            <Row label="Order ID" value={t.id} valueClass="font-mono" />
          </section>
          {(s === 'reserved' || s === 'sent' || s === 'disputed') && (
            <div className="flex gap-3 rounded-[14px] border border-gold/30 bg-gold/[0.07] px-4 py-3.5 text-[13px] leading-relaxed text-gold"><Lock className="mt-0.5 size-4 shrink-0" />{gotShort} reserved. Neither you nor the merchant can move it until release or a dispute decision. Simulated here.</div>
          )}
          {t.proof && (
            <section className="card p-5">
              <h3 className="font-display text-[15px] font-semibold">Your proof of transfer</h3>
              <button type="button" onClick={() => toast(t.proof!, { description: 'Preview is simulated in this prototype.' })} className="mt-3 flex w-full items-center gap-3 rounded-[12px] bg-surface-2 px-3.5 py-3 text-left hover:bg-surface-3">
                <span className="grid size-10 place-items-center rounded-[10px] bg-green/12 text-green"><FileCheck2 className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{t.proof}</span><span className="block text-xs text-ink-3">{t.proofKb} KB · uploaded {fmtTime(t.sentAt ?? now)}</span></span>
                <Eye className="size-[18px] text-ink-3" />
              </button>
            </section>
          )}
          {s === 'released' ? (
            <>
              <Button block size="lg" icon={Wallet} onClick={() => nav(t.to === 'NGN' ? '/wallet' : '/fx')}>{t.to === 'NGN' ? 'Go to wallet' : 'Back to FX'}</Button>
              <Button block variant="outline" icon={Download} onClick={() => fxReceipt(t, mc)}>Download receipt</Button>
            </>
          ) : (
            <>
              <Button block variant="outline" icon={MessageCircle} onClick={() => nav(s === 'disputed' ? '/messages?t=support' : `/messages?t=${mc.id}`)}>{s === 'disputed' ? 'Message moderator' : 'Message merchant'}</Button>
              {s === 'sent' && <Button block variant="destructive" icon={ShieldAlert} onClick={() => setSure(true)}>Raise dispute</Button>}
              {s === 'cancelled' && <Button block onClick={() => nav('/fx')}>Start a new exchange</Button>}
            </>
          )}
        </div>
      </div>

      <Modal open={proof} onClose={() => setProof(false)} width={480}>
        <h3 className="font-display text-[20px] font-bold">Add proof of transfer</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">Upload the {t.from === 'NGN' ? 'bank receipt' : 'SWIFT confirmation'} so {mc.name} can match your payment. Marking as sent is only a claim — escrow releases when the merchant confirms.</p>
        <button type="button" onClick={() => input.current?.click()} className={cn('mt-5 flex w-full items-center gap-3 rounded-[12px] border border-dashed px-4 py-4 text-left', file ? 'border-green/50 bg-green/[0.06]' : 'border-line-strong bg-surface-2 hover:border-gold/50')}>
          <span className={cn('grid size-10 place-items-center rounded-[10px]', file ? 'bg-green/15 text-green' : 'bg-gold/12 text-gold')}>{file ? <FileCheck2 className="size-[18px]" /> : <Upload className="size-[18px]" />}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{file ? file.name : 'Choose a file'}</span><span className="block text-xs text-ink-3">{file ? `${file.kb} KB · click to change` : 'PDF or image · up to 10 MB'}</span></span>
        </button>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => setProof(false)}>Not yet</Button>
          <Button icon={Check} disabled={!file} onClick={() => { if (!file) return; markSent(t.id, file.name, file.kb); setProof(false); toast.success('Payment marked as sent', { description: `${mc.name} has been notified.` }) }}>Confirm sent</Button>
        </div>
      </Modal>
      <Modal open={sure} onClose={() => setSure(false)} width={480}>
        <h3 className="font-display text-[20px] font-bold">Raise a dispute?</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">Only dispute if {mc.name} hasn't released after the window closes, or the amount is wrong. A moderator reviews your proof and escrow stays locked until a decision.</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => setSure(false)}>Keep waiting</Button>
          <Button variant="destructive" icon={ShieldAlert} onClick={() => { dispute(t.id); setSure(false); toast('Dispute opened', { description: 'A moderator will reply within 30 minutes.' }) }}>Open dispute</Button>
        </div>
      </Modal>
    </div>
  )
}

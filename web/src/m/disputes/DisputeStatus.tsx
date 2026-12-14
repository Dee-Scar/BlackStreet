import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { Check, CircleCheck, Download, FlaskConical, Gavel, Loader, Circle, MessageCircle, Paperclip, Scale, SearchX, Share2, Snowflake, Wallet, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useCountdown } from '@/components/ui'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { sellerById } from '@/data/p2p'
import { cn, downloadText, fmtDate, fmtTime, ngn } from '@/lib/utils'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'

const H = 3600_000
const D = 24 * H
const when = (t: number) => (new Date(t).toDateString() === new Date().toDateString() ? `Today, ${fmtTime(t)}` : `${fmtDate(t)}, ${fmtTime(t)}`)

export default function MDisputeStatus() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const d = useApp((s) => s.disputes.find((x) => x.id === id))
  const o = useApp((s) => s.orders.find((x) => x.id === d?.orderId))
  const resolveDispute = useApp((s) => s.resolveDispute)
  const left = useCountdown((d?.createdAt ?? 0) + D)
  const [extra, setExtra] = useState<string[]>([])
  const [withdraw, setWithdraw] = useState(false)
  const [appealed, setAppealed] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  useTitle(`Dispute ${id}`)

  if (!d || !o) return (
    <div>
      <MHeader back="/p2p/orders" title="Dispute" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Dispute not found</p></div>
    </div>
  )
  const p = sellerById(o.sellerId)!
  const cp = o.role === 'buyer' ? 'merchant' : 'buyer'
  const qty = `${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`
  const decidedAt = o.completedAt ?? Date.now()

  if (d.status === 'review') {
    const pct = Math.max(4, 100 - (left / (D / 1000)) * 100)
    const steps: [string, string, 'done' | 'active' | 'todo'][] = [
      ['Dispute submitted', when(d.createdAt), 'done'],
      ['Evidence received', when(d.createdAt + 10_000), 'done'],
      [`${cp[0]!.toUpperCase() + cp.slice(1)} notified`, when(d.createdAt + 60_000), 'done'],
      ...extra.map((f) => [`Evidence added · ${f}`, 'Just now', 'done'] as [string, string, 'done']),
      ['Moderator review', 'In progress', 'active'],
      ['Decision', 'Pending', 'todo'],
    ]
    return (
      <div>
        <MHeader back="/p2p/orders" title={`Dispute #${d.id}`} right={<MIconBtn icon={MessageCircle} label="Message moderator" className="border-0 bg-transparent" onClick={() => nav('/messages?t=support')} />} />
        <div className="mt-2"><MStatusGlyph tone="blue"><Gavel className="size-9" /></MStatusGlyph></div>
        <h2 className="mt-6 text-center font-display text-[23px] font-bold tracking-[-0.01em]">A moderator is on it</h2>
        <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">Escrow is frozen. Most disputes are decided within 24 hours.</p>
        <div className="mt-5 rounded-[16px] border border-line bg-surface px-4 py-3.5">
          <div className="flex items-center justify-between text-[13px]"><span className="text-ink-2">Expected decision</span><span className="font-semibold text-blue">within {Math.floor(left / 3600)}h {Math.floor((left % 3600) / 60)}m</span></div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full rounded-full bg-blue" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9 }} /></div>
        </div>
        <ol className="mt-3 rounded-[16px] border border-line bg-surface px-4">
          {steps.map(([t, w, st], i) => (
            <li key={t + i} className={cn('flex items-center gap-3 py-3 text-[13px]', i > 0 && 'border-t border-line')}>
              <span className={cn('grid size-5 shrink-0 place-items-center rounded-full', st === 'done' ? 'bg-green/15 text-green' : st === 'active' ? 'bg-blue/15 text-blue' : 'bg-surface-3 text-ink-3')}>
                {st === 'done' ? <Check className="size-3" strokeWidth={3} /> : st === 'active' ? <Loader className="size-3 animate-[spin_3s_linear_infinite]" /> : <Circle className="size-2.5" />}
              </span>
              <span className={cn('min-w-0 flex-1 truncate font-medium', st === 'todo' && 'text-ink-3')}>{t}</span>
              <span className="shrink-0 text-xs text-ink-3">{w}</span>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex items-center gap-2.5 rounded-[14px] border border-gold/30 bg-gold/[0.08] px-3.5 py-3 text-[13px] font-semibold text-gold"><Snowflake className="size-4" />{o.role === 'buyer' ? ngn(o.ngn, 0) : qty} held in escrow</div>

        <input ref={file} type="file" multiple hidden accept="image/*,.pdf" onChange={(e) => { const n = Array.from(e.target.files ?? []).map((f) => f.name); if (n.length) { setExtra((x) => [...x, ...n]); toast.success(`${n.length} file${n.length > 1 ? 's' : ''} added to the case`) } e.target.value = '' }} />
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => file.current?.click()} className="flex h-11 items-center justify-center gap-2 rounded-[12px] border border-line-strong text-[13px] font-medium"><Paperclip className="size-4" />Add evidence</button>
          <button type="button" onClick={() => setWithdraw(true)} className="flex h-11 items-center justify-center gap-2 rounded-[12px] border border-line-strong text-[13px] font-medium text-ink-3">Withdraw dispute</button>
        </div>
        <div className="mt-3 rounded-[14px] border border-dashed border-line-strong p-3.5 text-center">
          <p className="flex items-center justify-center gap-1.5 text-xs text-ink-3"><FlaskConical className="size-3.5 text-gold" />Prototype — simulate the decision</p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => { resolveDispute(d.id, 'won'); toast.success('Resolved in your favour') }} className="h-9 rounded-[10px] bg-green/15 text-[13px] font-semibold text-green">In my favour</button>
            <button type="button" onClick={() => { resolveDispute(d.id, 'lost'); toast(`Decided for the ${cp}`) }} className="h-9 rounded-[10px] bg-surface-3 text-[13px] font-semibold">Against me</button>
          </div>
        </div>
        <MBottomAction><button type="button" className={mBtn.ghost} onClick={() => nav('/messages?t=support')}><MessageCircle className="size-[18px]" />Message moderator</button></MBottomAction>
        <MSheet open={withdraw} onClose={() => setWithdraw(false)} title="Withdraw this dispute?">
          <p className="text-sm leading-relaxed text-ink-2">The case closes in the {cp}'s favour and the escrow is released to them. This can't be undone.</p>
          <div className="mt-5 flex gap-3"><button type="button" className={mBtn.ghost} onClick={() => setWithdraw(false)}>Keep dispute</button><button type="button" className={cn(mBtn.gold, 'bg-red text-white')} onClick={() => { resolveDispute(d.id, 'lost'); setWithdraw(false); toast('Dispute withdrawn') }}>Withdraw</button></div>
        </MSheet>
      </div>
    )
  }

  const won = d.status === 'won'
  const mins = Math.max(1, Math.round((Date.now() - decidedAt) / 60_000))
  const buyer = o.role === 'buyer'
  const text = won
    ? buyer
      ? `Bank records confirm ${ngn(o.ngn, 0)} reached the merchant at ${fmtTime(o.paidAt ?? o.createdAt)}. The merchant did not release within the agreed window, so escrow was settled to you.`
      : `The buyer could not show a transfer matching ${ngn(o.ngn, 0)} in your account. Escrow returned the ${qty} to your balance.`
    : buyer
      ? 'The merchant submitted a bank-certified statement showing no matching credit. Escrow was settled to the merchant.'
      : 'The buyer showed a bank-confirmed transfer to your account, so escrow was released to the buyer.'
  const dl = () => downloadText(`${d.id}-decision.txt`, ['BLACKSTREET — DISPUTE DECISION (SIMULATED)', '', `Dispute: ${d.id}`, `Order: ${o.id}`, `Reason: ${d.reason}`, `Outcome: ${won ? 'Resolved in your favour' : `Decided for the ${cp}`}`, '', text].join('\n'))
  return (
    <div>
      <MHeader back="/p2p/orders" title={`Dispute #${d.id}`} right={<MIconBtn icon={Share2} label="Share decision" className="border-0 bg-transparent" onClick={dl} />} />
      <div className="mt-2"><MStatusGlyph tone={won ? 'green' : 'red'}><Scale className="size-9" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[23px] font-bold tracking-[-0.01em]">{won ? 'Resolved in your favour' : `Decided for the ${cp}`}</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">{won ? `Escrow ${buyer ? 'released' : 'returned'} ${qty.replace('.00', '')} to your wallet ${mins} minute${mins === 1 ? '' : 's'} ago.` : `The escrow was settled to ${p.name}. You can appeal once within 7 days.`}</p>
      <div className="mt-5 rounded-[16px] border border-line bg-surface p-4">
        <div className="flex items-center gap-2.5"><Gavel className="size-[18px] text-gold" /><p className="flex-1 font-display text-[15px] font-semibold">Moderator decision</p>
          <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', won || appealed ? 'bg-green/15 text-green' : 'bg-amber/15 text-amber')}><CircleCheck className="size-3.5" />{won ? 'Final' : appealed ? 'Appealed' : 'Appealable'}</span></div>
        <p className="mt-2.5 text-[13px] leading-relaxed text-ink-2">{text}</p>
      </div>
      <MDetails className="mt-3" rows={[
        [won ? (buyer ? 'Released to you' : 'Returned to you') : `Settled to ${cp}`, qty, won ? 'text-green' : 'text-ink'],
        ['Dispute opened', when(d.createdAt)],
        ['Decided', when(decidedAt)],
        [won ? `${cp[0]!.toUpperCase() + cp.slice(1)} penalty` : 'Appeals remaining', won ? 'Rating -1.4%' : appealed ? '0 of 1' : '1 of 1', won ? 'text-red' : 'text-ink'],
      ]} />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          {won
            ? <button type="button" className={mBtn.gold} onClick={() => nav('/wallet')}><Wallet className="size-[18px]" />View wallet</button>
            : <button type="button" disabled={appealed} className={mBtn.gold} onClick={() => { setAppealed(true); toast.success('Appeal submitted', { description: 'A senior moderator will review the case.' }) }}><RotateCcw className="size-[18px]" />{appealed ? 'Appeal submitted' : 'Appeal decision'}</button>}
          <button type="button" className={mBtn.ghost} onClick={dl}><Download className="size-[18px]" />Download decision</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />
    </div>
  )
}

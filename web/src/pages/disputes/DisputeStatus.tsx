import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import {
  Search, CheckCircle2, Scale, Flag, Lock, Send, Eye, Clock, Paperclip, MessageSquare, Download, Wallet, Star, Gavel, LifeBuoy, ShieldCheck, FileText, XCircle, CircleCheck, Undo2, FileUp, X, FlaskConical, SearchX,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { BackLink, Badge, Button, Empty, IconBox, Modal, Panel, Row, Stepper, Timeline, useCountdown, type TLItem } from '@/components/ui'
import { Shine } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { cn, downloadText, fmtDate, fmtTime } from '@/lib/utils'
import { CaseFacts, DSP_STEPS, OrderStrip, ReasonCard, reasonByTitle } from './shared'

const H = 3_600_000
const D = 24 * H
const short = (t: number) => `${fmtDate(t).replace(/ \d{4}$/, '')} · ${fmtTime(t)}`

export default function DisputeStatus() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const d = useApp((s) => s.disputes.find((x) => x.id === id))
  const o = useApp((s) => s.orders.find((x) => x.id === d?.orderId))
  const resolveDispute = useApp((s) => s.resolveDispute)
  const [extra, setExtra] = useState<string[]>([])
  const [withdraw, setWithdraw] = useState(false)
  const [appealed, setAppealed] = useState(false)
  const [caseFile, setCaseFile] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const due = (d?.createdAt ?? 0) + D
  const left = useCountdown(due)
  const status = d?.status ?? 'review'
  useTitle(`Dispute ${id}`, !d || !o ? '' : status === 'review' ? `Step 4 of 4 · under review · ${o.id}` : `${status === 'won' ? 'Resolved' : 'Not upheld'} · ${fmtDate(Date.now())} · ${o.id}`)

  if (!d || !o) return <div className="card"><Empty icon={SearchX} title="Dispute not found" action={<Button to="/p2p/orders">My orders</Button>} /></div>
  const p = sellerById(o.sellerId)!
  const cp = o.role === 'buyer' ? 'seller' : 'buyer'
  const r = reasonByTitle(d.reason)
  const evidence = [...d.evidence, ...extra]
  const qty = `${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`
  const hrs = Math.floor(left / 3600)
  const mins = Math.floor((left % 3600) / 60)
  const decided = d.createdAt + 3 * D - 1.3 * H
  const won = status === 'won'

  const activity: TLItem[] = [
    { title: 'Dispute opened by you', body: `Reason: ${d.reason}. ${evidence.length} file${evidence.length === 1 ? '' : 's'} attached.`, state: 'fail', icon: Flag, time: short(d.createdAt) },
    { title: 'Escrow frozen by custody partner', body: `${qty} locked. Neither party can move the funds.`, state: 'sent', icon: Lock, time: short(d.createdAt + 20_000) },
    { title: `${cp === 'seller' ? 'Seller' : 'Buyer'} notified`, body: `${p.name} was sent the case summary and asked to respond.`, state: 'done', icon: Send, time: short(d.createdAt + 60_000) },
  ]
  if (status === 'review') {
    activity.push({ title: `${cp === 'seller' ? 'Seller' : 'Buyer'} viewed the case`, body: `Response window closes ${fmtDate(due)} at ${fmtTime(due)}.`, state: 'done', icon: Eye, time: short(d.createdAt + 1.4 * H) })
    extra.forEach((f) => activity.push({ title: 'You added evidence', body: f, state: 'done', icon: Paperclip, time: 'just now' }))
    activity.push({ title: `Awaiting ${cp} evidence`, body: 'Once they respond, the case is queued for a reviewer.', state: 'active', icon: Clock, time: 'Pending' })
  } else {
    activity.push(won
      ? { title: `${cp === 'seller' ? 'Seller' : 'Buyer'} response window closed`, body: `${p.name} submitted no evidence before the deadline.`, state: 'active', icon: Clock, time: short(due) }
      : { title: `${cp === 'seller' ? 'Seller' : 'Buyer'} submitted evidence`, body: `${p.name} uploaded a bank-certified statement.`, state: 'active', icon: FileText, time: short(d.createdAt + 20 * H) })
    activity.push({ title: 'Reviewer R-214 assigned', body: 'Case queued and assessed against the submitted evidence.', state: 'todo', icon: Gavel, time: short(d.createdAt + 46 * H) })
    activity.push({ title: won ? 'Decision issued in your favour' : `Decision issued for the ${cp}`, body: won ? 'Finding: claim upheld. Escrow directed to you.' : `Finding: claim not verified. Escrow directed to the ${cp}.`, state: won ? 'done' : 'todo', icon: won ? CircleCheck : Scale, time: short(decided) })
    activity.push({ title: won ? `${qty} ${o.role === 'buyer' ? 'credited to your wallet' : 'returned to your balance'}` : `${qty} ${o.role === 'buyer' ? 'returned to the seller' : 'released to the buyer'}`, body: won ? 'Reference BS-WAL-55210 · available immediately.' : 'Reference BS-WAL-55214 · your wallet balance is unchanged.', state: won ? 'done' : 'todo', icon: won ? Wallet : Undo2, time: short(decided) })
  }

  const download = (kind: string) => downloadText(`${d.id}-${kind}.txt`, [`BLACKSTREET — DISPUTE ${kind.toUpperCase()} (SIMULATED)`, '', `Case: ${d.id}`, `Order: ${o.id}`, `Reason: ${d.reason}`, `Status: ${status}`, '', 'Statement:', d.description, '', 'Evidence:', ...evidence.map((e) => ` - ${e}`)].join('\n'))

  const Submitted = (
    <Panel title="What you submitted" sub={`Locked on ${fmtDate(d.createdAt)} at ${fmtTime(d.createdAt)} · no longer editable`} action={<button onClick={() => setCaseFile(true)} className="flex items-center gap-1.5 text-[13px] text-ink-2 hover:text-ink"><FileText className="size-3.5" />View full case file</button>}>
      <ReasonCard r={r} />
      <CaseFacts o={o} files={evidence.length} />
    </Panel>
  )

  return (
    <div>
      <BackLink to={status === 'review' ? (o.role === 'buyer' ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`) : '/wallet'}>{status === 'review' ? 'Back to order' : 'Back to wallet'}</BackLink>
      <Stepper tone="red" steps={DSP_STEPS} current={status === 'review' ? 3 : 4} />
      <OrderStrip o={o} sub={`dispute ${status === 'review' ? 'opened' : 'resolved'} ${fmtDate(status === 'review' ? d.createdAt : decided)} at ${fmtTime(status === 'review' ? d.createdAt : decided)}`}
        right={status === 'review' ? 'frozen for review' : won ? (o.role === 'buyer' ? 'released to you' : 'returned to you') : `released to ${cp}`} rightTone={status === 'review' ? 'gold' : won ? 'green' : 'neutral'} />

      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <m.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={cn('rounded-[16px] border p-6', status === 'review' ? 'border-gold/70 bg-gold/[0.04]' : won ? 'border-green/60 bg-green/[0.05]' : 'border-line bg-surface')}>
            <div className="flex gap-4">
              <IconBox icon={status === 'review' ? Search : won ? CheckCircle2 : Scale} tone={status === 'review' ? 'gold' : won ? 'green' : 'neutral'} size={52} className="rounded-[12px]" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-[24px] font-bold">{status === 'review' ? 'Your dispute is under review' : won ? 'Resolved in your favour' : `Decided in the ${cp}'s favour`}</h2>
                  {status === 'review' ? <Badge tone="amber" icon={Clock}>Under review</Badge> : won ? <Badge tone="green" icon={CheckCircle2}>Escrow released</Badge> : <Badge icon={X}>Not upheld</Badge>}
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                  {status === 'review' ? `Case ${d.id} was filed on ${fmtDate(d.createdAt)} at ${fmtTime(d.createdAt)}. ${p.name} has been notified and has 24 hours to respond with their evidence.`
                    : won ? `The reviewer upheld your claim. ${qty} has been ${o.role === 'buyer' ? 'released from escrow into your wallet' : 'returned from reservation to your available balance'}.`
                      : `The reviewer could not verify your claim. The ${qty} has been ${o.role === 'buyer' ? 'returned to the seller' : 'released to the buyer'}. You can appeal once, within 7 days.`}
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {(status === 'review' ? [['Case reference', d.id, ''], ['Seller response due'.replace('Seller', cp === 'seller' ? 'Seller' : 'Buyer'), left > 0 ? `in ${hrs}h ${mins}m` : 'window closed', 'text-amber'], ['Decision expected by', fmtDate(d.createdAt + 5 * D), '']]
                : won ? [[o.role === 'buyer' ? 'Released to you' : 'Returned to you', qty, 'text-green'], ['Settled', `${fmtDate(decided)} · ${fmtTime(decided)}`, ''], ['Total case time', '2d 22h', '']]
                  : [['Outcome', 'Not upheld', 'text-ink-2'], ['Settled', `${fmtDate(decided)} · ${fmtTime(decided)}`, ''], ['Appeal window closes', fmtDate(decided + 7 * D), 'text-amber']]).map(([l, v, c]) => (
                <div key={l} className="rounded-[12px] border border-line bg-surface-2/70 px-4 py-3"><p className="text-[11px] text-ink-3">{l}</p><p className={cn('mt-0.5 font-display text-[17px] font-bold', l === 'Case reference' && 'font-mono', c)}>{v}</p></div>
              ))}
            </div>
          </m.section>

          {status !== 'review' && (
            <Panel title="Reviewer decision" sub={`Issued by reviewer R-214 · ${fmtDate(decided)} at ${fmtTime(decided)}`} action={<button onClick={() => download('ruling')} className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Download className="size-3.5" />Download ruling</button>}>
              <div className={cn('rounded-[10px] border-l-2 p-4', won ? 'border-green bg-green/[0.06]' : 'border-line-strong bg-surface-2')}>
                <p className={cn('text-[13px] font-semibold', won ? 'text-green' : 'text-ink-2')}>Finding · {won ? 'claim upheld in full' : 'payment not verified'}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{won ? `The submitted bank evidence confirms the ${o.role === 'buyer' ? `₦${o.ngn.toLocaleString()} transfer carrying the narration ${o.id}, matching the seller's verified account. The seller did not dispute receipt within the response window` : `no credit matching ${o.id} reached your verified account, and the buyer could not produce a bank-issued record of the transfer`}. Escrow is directed to you in full.` : `The evidence provided did not match the verified account details or narration for ${o.id}. The counterparty's bank-certified statement was accepted. Escrow is directed to the ${cp}.`}</p>
              </div>
              <p className="mt-5 mb-3 text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{won ? 'Evidence that decided the case' : 'What the reviewer could not confirm'}</p>
              <ul className="space-y-3">
                {(won ? [...evidence.slice(0, 2).map((e) => [e, 'Bank-issued record matching the order amount']), [`${cp === 'seller' ? 'Seller' : 'Buyer'} non-response`, `No evidence submitted before the window closed on ${fmtDate(due)}`]]
                  : [['Destination account did not match', 'Transfer went to ****8820, not the verified ****4471 on this offer'], ['Narration missing from the statement', `No line referencing ${o.id}`], [`${cp === 'seller' ? "Seller's" : "Buyer's"} account statement`, 'Bank-certified statement shows no matching record']]).map(([t, s], i) => (
                  <li key={t} className="flex gap-3">{won ? <CheckCircle2 className="mt-0.5 size-4 text-green" /> : i < 2 ? <XCircle className="mt-0.5 size-4 text-red" /> : <CircleCheck className="mt-0.5 size-4 text-ink-3" />}<div><p className="text-sm font-medium">{t}</p><p className="text-[11px] text-ink-3">{s}</p></div></li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="Case activity" sub={status === 'review' ? 'Every action on this case is logged and visible to both sides' : `Closed ${fmtDate(decided)} · retained for 7 years`}
            action={status === 'review' ? <span className="flex items-center gap-1.5 font-mono text-xs text-green"><span className="size-1.5 animate-pulse rounded-full bg-green" />live</span> : <Badge tone="green" icon={Lock}>Closed</Badge>}>
            <Timeline items={activity} />
          </Panel>
          {Submitted}
        </div>

        <div className="space-y-5">
          {status === 'review' ? (
            <>
              <Panel title="Review progress">
                <Timeline items={[
                  { title: 'Dispute filed', body: `Case ${d.id} is open and the ${cp} has been notified.`, state: 'done', time: `Done ${fmtTime(d.createdAt)}` },
                  { title: `${cp === 'seller' ? 'Seller' : 'Buyer'} responds`, body: `${p.name} is uploading their side of the evidence.`, state: 'active', icon: Clock, time: left > 0 ? `${hrs}h ${mins}m left` : 'Closed' },
                  { title: 'Reviewer assessment', body: 'An authorised reviewer reads both submissions.', state: 'todo', icon: Gavel, time: 'Queued' },
                  { title: 'Outcome issued', body: 'Escrow is released to the winning side.', state: 'todo', icon: Flag, time: `By ${fmtDate(d.createdAt + 5 * D).replace(/ \d{4}$/, '')}` },
                ]} />
              </Panel>
              <div className="flex gap-3.5 rounded-[14px] border border-line bg-surface-2 p-4"><IconBox icon={Lock} tone="blue" size={34} /><div><p className="font-display font-semibold">Escrow stays frozen</p><p className="mt-1 text-[13px] text-ink-2">The {qty} remains reserved for the whole review. No one can move it until the outcome is issued.</p></div></div>
              <input ref={fileRef} type="file" multiple hidden accept="image/*,.pdf" onChange={(e) => { const n = Array.from(e.target.files ?? []).map((f) => f.name); if (n.length) { setExtra((x) => [...x, ...n]); toast.success(`${n.length} file${n.length > 1 ? 's' : ''} added to the case`) } e.target.value = '' }} />
              <Button block size="lg" icon={Paperclip} className="group" onClick={() => fileRef.current?.click()}>Add more evidence<Shine /></Button>
              <Button block variant="ghost" icon={MessageSquare} to="/messages">Message the reviewer</Button>
              <Button block variant="ghost" className="text-ink-3" onClick={() => setWithdraw(true)}>Withdraw dispute</Button>
              <div className="rounded-[12px] border border-dashed border-line-strong p-4 text-center">
                <p className="flex items-center justify-center gap-1.5 text-xs text-ink-3"><FlaskConical className="size-3.5 text-gold" />Prototype — simulate the reviewer's decision</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button size="sm" variant="success" onClick={() => { resolveDispute(d.id, 'won'); toast.success('Dispute resolved in your favour') }}>In my favour</Button>
                  <Button size="sm" variant="secondary" onClick={() => { resolveDispute(d.id, 'lost'); toast(`Decided for the ${cp}`) }}>Against me</Button>
                </div>
              </div>
            </>
          ) : (
            <>
              <Panel title="Settlement">
                <div className="text-[13px]">
                  <Row className="py-1.5" label={won ? 'Released from escrow' : `Returned to ${cp}`} value={qty} />
                  <Row className="py-1.5" label="Dispute fee" value="0.00 USDT" />
                  <Row className="py-1.5" label={won ? 'Network fee' : 'Appeals remaining'} value={won ? '0.00 USDT' : appealed ? '0 of 1' : '1 of 1'} />
                  <Row className="py-1.5" label={won ? `${cp === 'seller' ? 'Seller' : 'Buyer'} penalty applied` : 'Effect on your rating'} value="— none" valueClass="text-ink-3" />
                </div>
                <div className={cn('mt-3 flex items-center justify-between rounded-[12px] border px-4 py-3', won ? 'border-green/40 bg-green/[0.07]' : 'border-line bg-surface-2')}><span className="text-xs font-semibold text-ink-2">Credited to wallet</span><span className={cn('font-display text-xl font-bold', won ? 'text-green' : 'text-ink-2')}>{won ? qty : '0.00 USDT'}</span></div>
                <p className="mt-3 text-[11px] text-ink-3">{won ? `Credited to your USDT balance on ${fmtDate(decided)} · reference BS-WAL-55210` : `Your wallet balance is unchanged. Reference BS-WAL-55214 · ${fmtDate(decided)}`}</p>
              </Panel>
              {won ? (
                <div className="flex gap-3.5 rounded-[14px] border border-line bg-surface-2 p-4"><IconBox icon={ShieldCheck} tone="green" size={34} /><div><p className="font-display font-semibold">Escrow did its job</p><p className="mt-1 text-[13px] text-ink-2">Your funds were protected for the whole case. The ruling and evidence stay on file if you ever need them.</p></div></div>
              ) : (
                <div className="flex gap-3.5 rounded-[14px] border border-line bg-surface-2 p-4"><IconBox icon={Gavel} tone="amber" size={34} /><div><p className="font-display font-semibold">{appealed ? 'Appeal submitted' : 'You can appeal once'}</p><p className="mt-1 text-[13px] text-ink-2">{appealed ? 'A second reviewer will reassess the case within 5 days. We will notify you of the result.' : `Submit new evidence by ${fmtDate(decided + 7 * D)} and a second reviewer will reassess the case.`}</p></div></div>
              )}
              {won ? <Button block size="lg" icon={Wallet} to="/wallet">Go to my wallet</Button>
                : <Button block size="lg" icon={Gavel} disabled={appealed} onClick={() => { setAppealed(true); toast.success('Appeal submitted', { description: 'A second reviewer has been assigned.' }) }}>{appealed ? 'Appeal in progress' : 'Appeal this decision'}</Button>}
              <Button block variant="ghost" icon={Download} onClick={() => download('case-file')}>Download case file</Button>
              {won ? <Button block variant="ghost" icon={Star} onClick={() => nav(o.role === 'buyer' ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`)}>Rate this trade</Button>
                : <Button block variant="ghost" icon={LifeBuoy} to="/messages">Contact support</Button>}
            </>
          )}
        </div>
      </div>

      <Modal open={withdraw} onClose={() => setWithdraw(false)}>
        <IconBox icon={Undo2} tone="amber" size={46} />
        <h3 className="mt-4 font-display text-[22px] font-bold">Withdraw this dispute?</h3>
        <p className="mt-2 text-sm text-ink-2">Withdrawing closes the case in the {cp}'s favour and the frozen {qty} is directed to them. You cannot reopen it.</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setWithdraw(false)}>Keep dispute</Button><Button variant="destructive" onClick={() => { resolveDispute(d.id, 'lost'); setWithdraw(false); toast('Dispute withdrawn') }}>Withdraw</Button></div>
      </Modal>
      <Modal open={caseFile} onClose={() => setCaseFile(false)} width={600}>
        <h3 className="font-display text-xl font-bold">Case file · {d.id}</h3>
        <p className="mt-1 text-xs text-ink-3">{o.id} · opened {fmtDate(d.createdAt)}</p>
        <p className="mt-5 text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Statement</p>
        <p className="mt-2 rounded-[10px] bg-surface-2 p-4 text-sm leading-relaxed text-ink-2">{d.description || '—'}</p>
        <p className="mt-5 text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Evidence</p>
        <ul className="mt-2 space-y-2">{evidence.map((e) => <li key={e} className="flex items-center gap-2.5 rounded-[10px] bg-surface-2 px-3 py-2.5 text-sm"><FileUp className="size-4 text-ink-3" />{e}</li>)}</ul>
        <Button block variant="secondary" icon={Download} className="mt-5" onClick={() => download('case-file')}>Download</Button>
      </Modal>
    </div>
  )
}

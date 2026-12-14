import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  Lock, ArrowRight, MessageSquare, XCircle, FlaskConical, CheckCircle2, XOctagon, BanknoteArrowUp, Clock, Check, TriangleAlert, UserX,
  EyeOff, MessageCircle, Info, Send, UserCheck, Paperclip, Scale, Wallet, Download, Repeat, FileCheck2, ThumbsUp, ThumbsDown, Ban, SearchX, Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, Checkbox, CopyBtn, Empty, IconBox, Modal, Notice, Panel, Row, Stepper, Timeline, Chip } from '@/components/ui'
import { Shine } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { cn, downloadText, fmtDate, fmtTimeSec, ngn } from '@/lib/utils'
import { orderTimeline } from './timeline'
import { AmountBox, BUY_STEPS, HeroCountdown, OrderHero, Steps, usdtFmt } from './shared'

const MIN = 60_000
const SIM_CONFIRM_MS = 18_000

export default function BuyOrder() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const o = useApp((s) => s.orders.find((x) => x.id === id))
  const wallet = useApp((s) => s.wallet)
  const banks = useApp((s) => s.bankAccounts)
  const { markPaid, cancelOrder, confirmReceipt, rateOrder } = useApp.getState()
  const [showPay, setShowPay] = useState(false)
  const [paidModal, setPaidModal] = useState(false)
  const [cancelModal, setCancelModal] = useState(false)
  const [debited, setDebited] = useState(false)
  const [tags, setTags] = useState<string[]>(['Fast release', 'Clear instructions'])
  const [vote, setVote] = useState<'positive' | 'negative'>('positive')
  const fileRef = useRef<HTMLInputElement>(null)
  const s = o ? sellerById(o.sellerId) : undefined

  const step = !o ? 0 : o.status === 'completed' ? 5 : o.status === 'paid' || showPay ? 3 : 2
  const sub = !o ? '' : o.status === 'completed' ? `Step 5 of 5 · ${o.id}` : o.status === 'paid' ? 'Step 4 of 5 · waiting for the seller' : o.status === 'reserved' ? (showPay ? `Step 4 of 5 · ${ngn(o.ngn)} due` : "Step 3 of 5 · seller's funds are reserved") : o.status === 'cancelled' ? 'Cancelled · no money moved' : o.status === 'disputed' ? 'Under dispute · funds frozen' : ''
  useTitle(!o ? 'Order' : o.status === 'completed' ? 'Order complete' : o.status === 'reserved' && showPay ? 'Pay the seller' : `Order ${o.id}`, sub)

  // Simulated seller confirmation once you have marked the order as paid
  const [simLeft, setSimLeft] = useState(0)
  useEffect(() => {
    if (!o || o.status !== 'paid' || o.role !== 'buyer') return
    const due = Math.max((o.paidAt ?? Date.now()) + SIM_CONFIRM_MS, Date.now() + 6000)
    const tick = setInterval(() => setSimLeft(Math.max(0, Math.round((due - Date.now()) / 1000))), 500)
    const t = setTimeout(() => { confirmReceipt(o.id); toast.success(`${s?.name} confirmed your payment`, { description: `${usdtFmt(o.qty)} USDT released to your wallet.` }) }, due - Date.now())
    return () => { clearTimeout(t); clearInterval(tick) }
  }, [o?.status, o?.id]) // eslint-disable-line

  if (!o) return <div className="card"><Empty icon={SearchX} title="Order not found" action={<Button to="/p2p/orders">My orders</Button>}>It may belong to another account or the link is incomplete.</Empty></div>
  if (o.role === 'seller') return <Navigate to={`/p2p/sell/${o.id}`} replace />
  if (!s) return null
  const qty = usdtFmt(o.qty)
  const bank = banks[0] ? `${banks[0].bank} ••••${banks[0].last4}` : 'GTBank ••••4471'

  const receipt = () => downloadText(`${o.id}-receipt.txt`, [
    'BLACKSTREET — P2P ORDER RECEIPT (SIMULATED)', '', `Order: ${o.id}`, `Seller: ${s.name}`, `Amount paid: ${ngn(o.ngn)}`, `Received: ${qty} USDT`, `Rate: ${ngn(o.rate)} / USDT`,
    `Method: ${o.method}`, `Created: ${fmtDate(o.createdAt)} ${fmtTimeSec(o.createdAt)}`, o.completedAt ? `Completed: ${fmtDate(o.completedAt)} ${fmtTimeSec(o.completedAt)}` : '', '', 'Timeline:',
    ...orderTimeline(o, { detailed: true }).map((t) => ` - ${typeof t.title === 'string' ? t.title : ''} ${t.time ?? ''}`),
  ].join('\n'))

  const doCancel = () => { cancelOrder(o.id); setCancelModal(false); toast('Order cancelled', { description: 'The seller’s reservation was released.' }) }
  const doPaid = () => { markPaid(o.id); setPaidModal(false); setShowPay(false); toast.success('Marked as paid', { description: `${s.name} has been asked to confirm receipt.` }) }

  const cancelBtn = <Button block variant="ghost" icon={XCircle} className="text-red hover:bg-red-soft hover:text-red" onClick={() => setCancelModal(true)}>Cancel order</Button>

  return (
    <div>
      {(o.status === 'reserved' || o.status === 'paid' || o.status === 'completed') && <Stepper steps={BUY_STEPS} current={step} />}
      <AnimatePresence mode="wait">
        <m.div key={o.status + String(showPay)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
          {/* ── Hero ── */}
          {o.status === 'reserved' && !showPay && (
            <OrderHero tone="green" icon={Lock} title="The seller's funds are reserved" badge={{ label: 'Funds Reserved', tone: 'green', icon: Lock }}
              meta={`Order ${o.id} · reserved at ${fmtTimeSec(o.reservedAt!)} WAT`} right={<HeroCountdown label="Pay within" target={o.reservedAt! + 30 * MIN} caption="before the order auto-cancels" />}>
              {qty} USDT belonging to {s.name} is now held by the custody partner. They cannot move it while this order is open. You are safe to send your payment.
            </OrderHero>
          )}
          {o.status === 'reserved' && showPay && (
            <OrderHero tone="gold" icon={BanknoteArrowUp} title={`Send ${ngn(o.ngn)} to ${s.name}`} badge={{ label: 'Awaiting Buyer Payment', tone: 'amber', icon: Clock }}
              meta={`Order ${o.id}`} right={<HeroCountdown label="Time remaining" target={o.reservedAt! + 30 * MIN} caption={`order auto-cancels at ${fmtTimeSec(o.reservedAt! + 30 * MIN).slice(0, 5)}`} />}>
              Transfer from a bank account in your own name and use the exact narration below. The seller's {qty} USDT stays reserved while you pay.
            </OrderHero>
          )}
          {o.status === 'paid' && (
            <OrderHero tone="blue" icon={Send} title="You marked this order as paid" badge={{ label: 'Awaiting Seller Confirmation', tone: 'blue', icon: UserCheck }}
              meta={`${o.id} · marked as paid at ${fmtTimeSec(o.paidAt!)} WAT`} right={<HeroCountdown tone="blue" label="Seller must respond in" target={o.paidAt! + 15 * MIN} caption="then you can escalate" />}>
              {s.name} has been notified to check their account. Your money has left your bank — the reserved USDT will release once they confirm, or if a dispute decides in your favour.
            </OrderHero>
          )}
          {o.status === 'completed' && (
            <OrderHero round tone="green" icon={CheckCircle2} title={`${qty} USDT is now in your wallet`} badge={{ label: 'Completed', tone: 'green', icon: CheckCircle2 }}
              meta={`${o.id} · completed ${fmtDate(o.completedAt!)} at ${fmtTimeSec(o.completedAt!)} WAT · total time ${Math.max(1, Math.round((o.completedAt! - o.createdAt) / MIN))} min`}>
              {s.name} confirmed your payment and the custody partner released the reserved funds. The order is closed and recorded in your transaction history.
            </OrderHero>
          )}
          {o.status === 'cancelled' && (
            <OrderHero tone="red" icon={Ban} title="This order was cancelled" badge={{ label: 'Cancelled', tone: 'neutral' }} meta={`${o.id} · cancelled ${o.cancelledAt ? fmtTimeSec(o.cancelledAt) : ''}`}>
              The seller's reservation was released and no money moved. You can open a new order at any time.
            </OrderHero>
          )}
          {o.status === 'disputed' && (
            <OrderHero tone="red" icon={Scale} title="This order is under dispute" badge={{ label: 'Disputed', tone: 'red', icon: TriangleAlert }} meta={`${o.id} · ${o.disputeId ?? ''}`}
              right={o.disputeId && <Button variant="danger" onClick={() => nav(`/disputes/${o.disputeId}`)}>View dispute</Button>}>
              The reserved {qty} USDT is frozen. A moderator will review the evidence from both sides and decide where it goes.
            </OrderHero>
          )}

          <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
            {/* ── Left column ── */}
            <div className="space-y-5">
              {o.status === 'reserved' && showPay ? (
                <>
                  <Panel title="Seller's bank details" sub="Pay exactly this amount to this account" bodyClass="space-y-3">
                    {[
                      ['Amount to send', ngn(o.ngn), true, o.ngn.toFixed(2)],
                      ['Bank name', s.bank.name, false, ''],
                      ['Account number', s.bank.number.split('').join(' '), false, s.bank.number],
                      ['Account name', s.bank.account, false, s.bank.account],
                      ['Transfer narration', o.id, true, o.id],
                    ].map(([l, v, hi, c]) => (
                      <div key={l as string} className={cn('flex items-center justify-between rounded-[12px] border px-4 py-3', hi ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}>
                        <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{l as string}</p><p className={cn('mt-0.5 font-display text-[17px] font-semibold', hi && 'text-gold', (l === 'Account number' || l === 'Transfer narration') && 'font-mono')}>{v as string}</p></div>
                        {c && <CopyBtn text={c as string} />}
                      </div>
                    ))}
                  </Panel>
                  <Panel title="Before you mark this as paid">
                    <ul className="space-y-3.5 text-[13px] text-ink-2">
                      <li className="flex gap-3"><TriangleAlert className="size-4 shrink-0 text-amber" />Only mark the order as paid after your bank confirms the debit. Marking early is the most common cause of disputes.</li>
                      <li className="flex gap-3"><UserX className="size-4 shrink-0 text-red" />Do not pay from someone else's account. Name mismatches are rejected and the order will be disputed.</li>
                      <li className="flex gap-3"><EyeOff className="size-4 shrink-0 text-amber" />Do not write crypto, USDT or BlackStreet in the narration. Use only the order reference.</li>
                      <li className="flex gap-3"><MessageCircle className="size-4 shrink-0 text-blue" />Keep all conversation inside BlackStreet chat so support can read it if a dispute is opened.</li>
                    </ul>
                  </Panel>
                </>
              ) : (
                <Panel title="Order progress" sub={o.status === 'reserved' ? 'Both you and the seller see this timeline' : undefined}>
                  <Timeline items={orderTimeline(o, { detailed: o.status === 'reserved' })} />
                </Panel>
              )}

              {o.status === 'reserved' && !showPay && (
                <Panel title="What reservation does and does not mean" bodyClass="grid grid-cols-2 gap-4">
                  <div className="rounded-[12px] border border-line bg-surface-2 p-4"><p className="flex items-center gap-2.5 font-display font-semibold"><IconBox icon={CheckCircle2} tone="green" size={26} />What it protects</p><p className="mt-2.5 text-[13px] text-ink-2">The seller cannot disappear with the USDT. It is out of their control until this order resolves.</p></div>
                  <div className="rounded-[12px] border border-line bg-surface-2 p-4"><p className="flex items-center gap-2.5 font-display font-semibold"><IconBox icon={XOctagon} tone="red" size={26} />What it does not do</p><p className="mt-2.5 text-[13px] text-ink-2">It does not move your naira, and it does not verify that you paid. Only the seller's confirmation or a dispute decision releases the funds.</p></div>
                </Panel>
              )}
              {o.status === 'paid' && (
                <Panel title="If the seller does not respond">
                  <p className="mb-5 text-sm text-ink-2">Your funds are not lost. The seller's USDT stays reserved until this order is resolved — it cannot be released back to them without your confirmation or a decision from the dispute team.</p>
                  <Steps items={[
                    { title: 'Message the seller', body: 'Most delays are simply the seller being away from their phone.', tone: 'blue' },
                    { title: 'Wait for the response window to end', body: 'After 15 minutes without confirmation you can escalate.', tone: 'amber' },
                    { title: 'Open a dispute with evidence', body: 'Upload your bank receipt. The dispute team reviews and decides where the reserved funds go.', tone: 'red' },
                  ]} />
                </Panel>
              )}
              {o.status === 'completed' && (
                <Panel title="Rate this seller" sub="Your feedback shapes their reputation score">
                  {o.feedback ? (
                    <m.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-3 rounded-[12px] border border-green/50 bg-green/[0.06] p-4 text-sm"><Sparkles className="size-5 text-green" />Thanks — you left <b className="text-green">{o.feedback}</b> feedback for {s.name}.</m.div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        {(['positive', 'negative'] as const).map((v) => (
                          <button key={v} onClick={() => setVote(v)} className={cn('flex h-12 items-center justify-center gap-2 rounded-[10px] border font-display font-semibold transition-colors',
                            vote === v ? (v === 'positive' ? 'border-green bg-green/[0.08] text-green' : 'border-red bg-red/[0.08] text-red') : 'border-line bg-surface-2 text-ink-2 hover:text-ink')}>
                            {v === 'positive' ? <ThumbsUp className="size-4" /> : <ThumbsDown className="size-4" />}{v === 'positive' ? 'Positive' : 'Negative'}
                          </button>
                        ))}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {(vote === 'positive' ? ['Fast release', 'Clear instructions', 'Fair rate', 'Responsive'] : ['Slow release', 'Unresponsive', 'Asked to go off-platform', 'Rate changed']).map((t) => (
                          <Chip key={t} active={tags.includes(t)} onClick={() => setTags((x) => x.includes(t) ? x.filter((y) => y !== t) : [...x, t])}>{t}</Chip>
                        ))}
                      </div>
                      <Button variant="outline" className="mt-5" onClick={() => { rateOrder(o.id, vote); toast.success('Feedback submitted') }}>Submit feedback</Button>
                    </>
                  )}
                </Panel>
              )}
            </div>

            {/* ── Right column ── */}
            <div className="space-y-5">
              {o.status === 'reserved' && !showPay && (
                <>
                  <Panel title="Reserved for you">
                    <AmountBox tone="green" value={`${qty} USDT`} caption="held by custody partner (simulated)" />
                    <Row label="Seller" value={s.name} /><Row label="You pay" value={ngn(o.ngn)} /><Row label="Rate" value={`${ngn(o.rate)} / USDT`} /><Row label="Reserved at" value={`${fmtTimeSec(o.reservedAt!)} WAT`} />
                  </Panel>
                  <Button block size="lg" iconRight={ArrowRight} className="group" onClick={() => setShowPay(true)}>View payment instructions<Shine /></Button>
                  <Button block variant="outline" icon={MessageSquare} to="/messages">Message seller</Button>
                  {cancelBtn}
                  <Notice tone="amber" icon={FlaskConical} title="Simulated custody">No authorised custody provider is connected. Do not treat this reservation as real protection.</Notice>
                </>
              )}
              {o.status === 'reserved' && showPay && (
                <>
                  <Panel title="Order summary">
                    <Row label="Status" value="Awaiting your payment" valueClass="text-amber" />
                    <Row label="Reserved by seller" value={`${qty} USDT`} valueClass="text-gold" /><Row label="You pay" value={ngn(o.ngn)} />
                    <Row label="You receive" value={`${qty} USDT`} valueClass="text-green" /><Row label="Rate" value={`${ngn(o.rate)} / USDT`} /><Row label="Seller" value={s.name} />
                  </Panel>
                  <Button block size="lg" icon={Check} className="group" onClick={() => setPaidModal(true)}>I have sent the payment<Shine /></Button>
                  <Button block variant="outline" icon={MessageSquare} to="/messages">Message seller</Button>
                  {cancelBtn}
                  <Notice icon={Info} title={'"Paid" is a claim, not a verification'}>Marking the order as paid tells the seller to check their account. It does not release the reserved USDT on its own.</Notice>
                </>
              )}
              {o.status === 'paid' && (
                <>
                  <Panel title="Your payment claim">
                    <Row label="Amount sent" value={ngn(o.ngn)} /><Row label="From account" value={bank} /><Row label="Narration used" value={o.id} />
                    <Row label="Marked at" value={`${fmtTimeSec(o.paidAt!)} WAT`} /><Row label="Proof attached" value={o.proof ?? 'None'} valueClass={o.proof ? 'text-green truncate max-w-[180px]' : 'text-ink-3'} />
                    <Row label="Verified by seller" value="Not yet" valueClass="text-amber" />
                  </Panel>
                  <Button block size="lg" icon={MessageSquare} to="/messages">Message seller</Button>
                  <input ref={fileRef} type="file" accept="image/*,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { markPaid(o.id, f.name); toast.success('Payment proof attached', { description: f.name }) } }} />
                  <Button block variant="secondary" icon={Paperclip} onClick={() => fileRef.current?.click()}>{o.proof ? 'Replace payment proof' : 'Attach payment proof'}</Button>
                  <Button block variant="danger" icon={Scale} onClick={() => nav(`/disputes/new/${o.id}`)}>Open a dispute</Button>
                  <Notice tone="green" icon={Lock} title="The USDT is still reserved">The seller cannot take back or spend the {qty} USDT while this order is open, even though you have already paid.</Notice>
                  <div className="rounded-[12px] border border-dashed border-line-strong p-3.5 text-center text-xs text-ink-3">
                    <span className="inline-flex items-center gap-1.5"><FlaskConical className="size-3.5 text-gold" />Prototype: {s.name} confirms automatically in <b className="text-ink num">{simLeft}s</b></span>
                    <button onClick={() => confirmReceipt(o.id)} className="mt-1.5 block w-full font-semibold text-gold hover:underline">Simulate confirmation now</button>
                  </div>
                </>
              )}
              {o.status === 'completed' && (
                <>
                  <Panel title="Wallet updated" bodyClass="space-y-3">
                    <div className="rounded-[12px] border border-line bg-surface-2 p-4"><p className="flex items-center gap-2 text-xs font-semibold text-ink-2"><Wallet className="size-3.5 text-green" />Available balance</p><p className="mt-1.5 flex items-center gap-2 text-sm"><span className="text-ink-3 line-through decoration-ink-3/50">{ngn(wallet.available + o.ngn)}</span><ArrowRight className="size-3.5 text-ink-3" /><span className="font-semibold text-green">{ngn(wallet.available)} + {o.qty.toLocaleString()} USDT</span></p></div>
                    <div className="rounded-[12px] border border-line bg-surface-2 p-4"><p className="flex items-center gap-2 text-xs font-semibold text-ink-2"><Lock className="size-3.5 text-gold" />Reserved balance</p><p className="mt-1.5 flex items-center gap-2 text-sm"><span className="text-ink-3">{ngn(wallet.reserved + o.ngn)}</span><ArrowRight className="size-3.5 text-ink-3" /><span className="font-semibold text-gold">{ngn(wallet.reserved)}</span></p></div>
                  </Panel>
                  <Button block size="lg" icon={Wallet} to="/wallet">Go to wallet</Button>
                  <Button block variant="secondary" icon={Download} onClick={receipt}>Download receipt</Button>
                  <Button block variant="outline" icon={Repeat} onClick={() => nav(`/p2p/buy/${o.offerId}`)}>Trade with this seller again</Button>
                  <Notice icon={FileCheck2} title="Receipt saved">A full record including the escrow timeline is attached to transaction {o.id} in your history.</Notice>
                </>
              )}
              {(o.status === 'cancelled' || o.status === 'disputed') && (
                <>
                  <Panel title="Order summary">
                    <Row label="Seller" value={s.name} /><Row label="Amount" value={ngn(o.ngn)} /><Row label="USDT" value={`${qty} USDT`} /><Row label="Rate" value={`${ngn(o.rate)} / USDT`} /><Row label="Method" value={o.method} />
                  </Panel>
                  <Button block to="/p2p">Back to marketplace</Button>
                  <Button block variant="outline" to="/p2p/orders">My orders</Button>
                </>
              )}
            </div>
          </div>
        </m.div>
      </AnimatePresence>

      <Modal open={paidModal} onClose={() => setPaidModal(false)}>
        <IconBox icon={Send} tone="blue" size={46} />
        <h3 className="mt-4 font-display text-[22px] font-bold">Have you sent {ngn(o.ngn)}?</h3>
        <p className="mt-2 text-sm text-ink-2">{s.name} will be asked to check their {s.bank.name} account. Marking as paid before your bank confirms the debit can lead to a dispute against you.</p>
        <div className="mt-5 rounded-[12px] border border-line bg-surface-2 p-4"><Checkbox checked={debited} onChange={setDebited}><span className="text-ink">My bank has confirmed the debit of {ngn(o.ngn)} to {s.bank.account}, with narration {o.id}.</span></Checkbox></div>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setPaidModal(false)}>Not yet</Button><Button icon={Check} disabled={!debited} onClick={doPaid}>Mark as paid</Button></div>
      </Modal>
      <Modal open={cancelModal} onClose={() => setCancelModal(false)}>
        <IconBox icon={XCircle} tone="red" size={46} />
        <h3 className="mt-4 font-display text-[22px] font-bold">Cancel this order?</h3>
        <p className="mt-2 text-sm text-ink-2">Only cancel if you have <b className="text-ink">not</b> sent any money. The seller's {qty} USDT reservation will be released immediately and the reserved {ngn(o.ngn)} returns to your available balance.</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setCancelModal(false)}>Keep order</Button><Button variant="destructive" onClick={doCancel}>Cancel order</Button></div>
      </Modal>
    </div>
  )
}

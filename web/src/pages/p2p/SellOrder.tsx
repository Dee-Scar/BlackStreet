import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  Lock, MessageSquare, XCircle, Hourglass, Eye, ShieldX, Send, CircleCheck, Scale, TriangleAlert, Paperclip, Wallet, Plus, Download, CheckCircle2, FlaskConical, SearchX, Ban, Coins, Banknote,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Button, Checkbox, Empty, IconBox, Modal, Notice, OtpInput, Panel, Row, Timeline, Verified } from '@/components/ui'
import { NumberTicker, Shine } from '@/components/fx'
import { sellerById, sellers } from '@/data/p2p'
import { cn, downloadText, fmtDate, fmtTimeSec, ngn, sleep } from '@/lib/utils'
import { orderTimeline } from './timeline'
import { confirmRelease } from '@/components/live/AppLock'
import { useReleaseBio, bioName } from '@/lib/appLock'
import { LIVE } from '@/lib/env'
import { AmountBox, HeroCountdown, OrderHero, usdtFmt } from './shared'

const MIN = 60_000
const SIM_PAY_MS = 14_000

export default function SellOrder() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const bioOn = useReleaseBio((s) => LIVE && !!s.id)
  const o = useApp((s) => s.orders.find((x) => x.id === id))
  const wallet = useApp((s) => s.wallet)
  const banks = useApp((s) => s.bankAccounts)
  const { cancelOrder, confirmReceipt, simulateBuyerPaid } = useApp.getState()
  const [checks, setChecks] = useState([false, false, false])
  const [release, setRelease] = useState(false)
  const [ack, setAck] = useState(false)
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [cancelModal, setCancelModal] = useState(false)
  const [proofModal, setProofModal] = useState(false)
  const [simLeft, setSimLeft] = useState(0)
  const b = o ? sellerById(o.sellerId) : undefined
  const myBank = banks.find((x) => x.isDefault) ?? banks[0]
  const bankLbl = myBank ? `${myBank.bank} ••••${myBank.last4}` : 'GTBank ••••7190'

  useTitle(!o ? 'Order' : o.status === 'paid' ? 'Verify payment' : o.status === 'completed' ? 'Order complete' : `Order ${o.id}`,
    !o ? '' : o.status === 'paid' ? `Order ${o.id} · buyer says they have paid` : o.status === 'reserved' ? 'Your funds are reserved · awaiting buyer payment' : o.status === 'completed' ? `${o.id} · released ${fmtTimeSec(o.completedAt!)}` : o.status === 'disputed' ? 'Under dispute · funds frozen' : 'Cancelled')

  // Simulated buyer payment while the order waits on them
  useEffect(() => {
    if (!o || o.status !== 'reserved' || o.role !== 'seller') return
    const due = Date.now() + SIM_PAY_MS
    const tick = setInterval(() => setSimLeft(Math.max(0, Math.round((due - Date.now()) / 1000))), 500)
    const t = setTimeout(() => { simulateBuyerPaid(o.id); toast(`${b?.name} marked the order as paid`, { description: 'Check your bank account before confirming.' }) }, SIM_PAY_MS)
    return () => { clearTimeout(t); clearInterval(tick) }
  }, [o?.status, o?.id]) // eslint-disable-line

  if (!o) return <div className="card"><Empty icon={SearchX} title="Order not found" action={<Button to="/p2p/orders">My orders</Button>} /></div>
  if (o.role === 'buyer') return <Navigate to={`/p2p/orders/${o.id}`} replace />
  if (!b) return null
  const qty = usdtFmt(o.qty)
  const allChecked = checks.every(Boolean)

  const doRelease = async () => {
    if (bioOn && !(await confirmRelease())) return
    setBusy(true)
    await sleep(1100)
    confirmReceipt(o.id)
    setBusy(false); setRelease(false); setPin(''); setAck(false)
    toast.success('Funds released', { description: `${ngn(o.ngn)} is now in your available balance.` })
  }
  const receipt = () => downloadText(`${o.id}-receipt.txt`, ['BLACKSTREET — P2P SELL RECEIPT (SIMULATED)', '', `Order: ${o.id}`, `Buyer: ${b.name}`, `Sold: ${qty} USDT`, `Received: ${ngn(o.ngn)}`, `Rate: ${ngn(o.rate)} / USDT`, `Completed: ${o.completedAt ? fmtDate(o.completedAt) + ' ' + fmtTimeSec(o.completedAt) : '-'}`].join('\n'))
  const releaseSecs = o.completedAt && o.paidAt ? Math.round((o.completedAt - o.paidAt) / 1000) : 0
  const me = sellers[0]!

  return (
    <div>
      <AnimatePresence mode="wait">
        <m.div key={o.status} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3 }}>
          {o.status === 'reserved' && (
            <OrderHero tone="gold" icon={Lock} title={`${qty} USDT has been reserved from your balance`} badge={{ label: 'Funds Reserved', tone: 'gold', icon: Lock }}
              meta={`Order ${o.id} · reserved at ${fmtTimeSec(o.reservedAt!)} WAT`} right={<HeroCountdown label="Buyer must pay within" target={o.reservedAt! + 30 * MIN} caption="buyer has not marked payment yet" />}>
              A buyer opened an order against your offer, so the matching amount moved from your available balance into reservation. You cannot withdraw or sell it while this order is open.
            </OrderHero>
          )}
          {o.status === 'paid' && (
            <OrderHero tone="blue" icon={Send} title={`${b.name} marked this order as paid`} badge={{ label: 'Payment Marked as Sent', tone: 'blue', icon: Send }}
              meta={`Order ${o.id} · marked as paid at ${fmtTimeSec(o.paidAt!)} WAT`} right={<HeroCountdown tone="blue" label="Respond within" target={o.paidAt! + 15 * MIN} caption="then the buyer can escalate" />}>
              This is the buyer's claim. BlackStreet has not verified it. Check your {myBank?.bank ?? 'GTBank'} account yourself before you confirm — confirming releases {qty} USDT and cannot be undone.
            </OrderHero>
          )}
          {o.status === 'completed' && (
            <OrderHero round tone="green" icon={CheckCircle2} title={`Order completed — ${ngn(o.ngn)} is yours`} badge={{ label: 'Completed', tone: 'green', icon: CheckCircle2 }}
              meta={`${o.id} · completed ${fmtDate(o.completedAt!)} at ${fmtTimeSec(o.completedAt!)} WAT · released in ${Math.floor(releaseSecs / 60)} min ${releaseSecs % 60} s`}>
              You confirmed receipt and the reserved {qty} USDT was released to {b.name}. Your reputation and completion rate have been updated.
            </OrderHero>
          )}
          {o.status === 'cancelled' && <OrderHero tone="red" icon={Ban} title="This order was cancelled" badge={{ label: 'Cancelled', tone: 'neutral' }} meta={o.id}>The reservation was released — {qty} USDT is back in your available balance.</OrderHero>}
          {o.status === 'disputed' && (
            <OrderHero tone="red" icon={Scale} title="This order is under dispute" badge={{ label: 'Disputed', tone: 'red', icon: TriangleAlert }} meta={`${o.id} · ${o.disputeId ?? ''}`}
              right={o.disputeId && <Button variant="danger" onClick={() => nav(`/disputes/${o.disputeId}`)}>View dispute</Button>}>
              The reserved {qty} USDT stays frozen until the dispute team decides. Upload any bank statements that support your position.
            </OrderHero>
          )}

          <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
            <div className="space-y-5">
              {o.status === 'paid' ? (
                <>
                  <Panel title="The buyer's payment claim" sub="What they told us — not what we verified" bodyClass="space-y-2.5">
                    {[['Amount they say they sent', ngn(o.ngn)], ['From account', `${b.bank.name.split(' ')[0]} ••••${b.bank.number.slice(-4)}`], ['Account name given', b.name], ['Narration used', o.id], ['Marked as paid at', `${fmtDate(o.paidAt!)}, ${fmtTimeSec(o.paidAt!)} WAT`]].map(([l, v]) => (
                      <div key={l} className="flex items-center justify-between rounded-[10px] border border-line bg-surface-2 px-4 py-3 text-sm"><span className="text-ink-2">{l}</span><span className={cn('font-medium', l === 'Narration used' && 'font-mono')}>{v}</span></div>
                    ))}
                    {o.proof && (
                      <div className="flex items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-4 py-3">
                        <IconBox icon={Paperclip} tone="blue" size={36} />
                        <div className="flex-1"><p className="text-sm font-medium">{o.proof}</p><p className="text-[11px] text-ink-3">Attached by buyer · 248 KB · a screenshot is not proof of settlement</p></div>
                        <Button size="sm" variant="outline" onClick={() => setProofModal(true)}>View</Button>
                      </div>
                    )}
                  </Panel>
                  <Panel title="Check these before confirming" sub="All three must be true" bodyClass="space-y-3">
                    {[['The money is in my account', 'Not just a pending credit or an SMS alert — the balance has actually increased.'], [`The amount is exactly ${ngn(o.ngn)}`, 'Partial payments must be disputed, not confirmed.'], ["The sender's name matches the buyer", 'Third-party payments are a common fraud pattern. Dispute if the names differ.']].map(([t, d], i) => (
                      <button key={t} onClick={() => setChecks((c) => c.map((v, k) => (k === i ? !v : v)))} className={cn('flex w-full gap-3 rounded-[12px] border p-4 text-left transition-colors', checks[i] ? 'border-green/70 bg-green/[0.04]' : 'border-line bg-surface-2 hover:border-line-strong')}>
                        <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] border transition-colors', checks[i] ? 'border-gold bg-gold text-on-gold' : 'border-line-strong')}>{checks[i] && <CircleCheck className="size-3.5" />}</span>
                        <span><span className="block font-display text-[15px] font-semibold">{t}</span><span className="text-[13px] text-ink-2">{d}</span></span>
                      </button>
                    ))}
                  </Panel>
                </>
              ) : o.status === 'completed' ? (
                <>
                  <Panel title="Your wallet after this order" sub="Simulated balances">
                    <div className="grid grid-cols-3 gap-3">
                      {[[Coins, 'Available USDT', usdtFmt(wallet.usdt), usdtFmt(wallet.usdt), 'text-green'], [Lock, 'Reserved USDT', usdtFmt(wallet.usdtReserved + o.qty), usdtFmt(wallet.usdtReserved), 'text-gold'], [Banknote, 'Available NGN', ngn(wallet.available - o.ngn), null, 'text-green']].map(([I, l, before, after, c]) => {
                        const Ic = I as typeof Coins
                        return (
                          <div key={l as string} className="rounded-[12px] border border-line bg-surface-2 p-4">
                            <p className="flex items-center gap-2 text-xs text-ink-2"><Ic className="size-3.5" />{l as string}</p>
                            <p className="mt-2 text-xs text-ink-3">{before as string}</p>
                            <p className={cn('font-display text-[22px] font-bold', c as string)}>{after ? after as string : <NumberTicker value={wallet.available} format={(n) => ngn(n)} />}</p>
                          </div>
                        )
                      })}
                    </div>
                    <p className="mt-4 text-[13px] text-ink-2">The {qty} USDT reservation has cleared. Your naira proceeds are immediately available for withdrawal, transfer or a new offer.</p>
                  </Panel>
                  <Panel title="Order progress"><Timeline items={orderTimeline(o)} /></Panel>
                </>
              ) : (
                <>
                  <Panel title="Order progress" sub="You and the buyer see the same timeline"><Timeline items={orderTimeline(o)} /></Panel>
                  {o.status === 'reserved' && (
                    <Panel title="What you should do now" bodyClass="space-y-4">
                      {[[Hourglass, 'amber', 'Wait for the payment alert', 'Do not confirm anything yet. The buyer has not marked this order as paid.'], [Eye, 'blue', `Watch your ${myBank?.bank ?? 'GTBank'} account`, `Payment will arrive with the narration ${o.id} from a bank account matching the buyer's name.`], [ShieldX, 'red', 'Never release outside BlackStreet', 'If the buyer asks you to confirm before money lands, or to move to WhatsApp, refuse and report it.']].map(([I, t, h, d]) => (
                        <div key={h as string} className="flex gap-3"><IconBox icon={I as typeof Eye} tone={t as 'amber'} size={28} /><div><p className="font-display text-[15px] font-semibold">{h as string}</p><p className="text-[13px] text-ink-2">{d as string}</p></div></div>
                      ))}
                    </Panel>
                  )}
                </>
              )}
            </div>

            <div className="space-y-5">
              {o.status === 'reserved' && (
                <>
                  <Panel title="Reserved from you">
                    <AmountBox value={`${qty} USDT`} caption="locked until this order resolves" />
                    <Row label="You receive" value={ngn(o.ngn)} valueClass="text-green" /><Row label="Rate" value={`${ngn(o.rate)} / USDT`} /><Row label="Payment method" value={o.method} /><Row label="Available after reserve" value={`${usdtFmt(wallet.usdt)} USDT`} />
                  </Panel>
                  <Panel title="Buyer">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Avatar name={b.name} size={40} /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display font-semibold">{b.name}{b.verified && <Verified />}</p><p className="text-[11px] text-ink-3">{b.orders} orders · {b.completion}% completion · member since {b.since}</p></div></div>
                    <Button block variant="outline" icon={MessageSquare} className="mt-4" to="/messages">Message buyer</Button>
                  </Panel>
                  <Button block size="lg" variant="secondary" icon={Lock} disabled>Confirm receipt (not yet available)</Button>
                  <Button block variant="ghost" icon={XCircle} className="text-red hover:bg-red-soft hover:text-red" onClick={() => setCancelModal(true)}>Cancel order</Button>
                  <Notice tone="amber" icon={Hourglass} title="Nothing to do until the buyer pays">If the window expires without payment, the order cancels automatically and your {qty} USDT returns to available balance.</Notice>
                  <div className="rounded-[12px] border border-dashed border-line-strong p-3.5 text-center text-xs text-ink-3">
                    <span className="inline-flex items-center gap-1.5"><FlaskConical className="size-3.5 text-gold" />Prototype: {b.name} pays automatically in <b className="text-ink num">{simLeft}s</b></span>
                    <button onClick={() => simulateBuyerPaid(o.id)} className="mt-1.5 block w-full font-semibold text-gold hover:underline">Simulate buyer payment now</button>
                  </div>
                </>
              )}
              {o.status === 'paid' && (
                <>
                  <Panel title="You are releasing">
                    <AmountBox value={`${qty} USDT`} caption={`to ${b.name} · irreversible`} />
                    <Row label="You receive" value={ngn(o.ngn)} valueClass="text-green" /><Row label="Verify in" value={bankLbl} /><Row label="Expected narration" value={o.id} />
                  </Panel>
                  <Button block size="lg" icon={CircleCheck} disabled={!allChecked} className="group" onClick={() => setRelease(true)}>Payment received — release<Shine /></Button>
                  {!allChecked && <p className="-mt-2 text-center text-xs text-ink-3">Tick all three checks to continue</p>}
                  <Button block variant="outline" icon={MessageSquare} to="/messages">Ask the buyer a question</Button>
                  <Button block variant="danger" icon={Scale} onClick={() => nav(`/disputes/new/${o.id}`)}>I have not been paid</Button>
                  <Notice tone="red" icon={TriangleAlert} title="Releasing cannot be undone">Once you confirm, the reserved USDT leaves your wallet permanently. If you confirm without being paid, BlackStreet cannot recover it for you.</Notice>
                </>
              )}
              {o.status === 'completed' && (
                <>
                  <Panel title="Order summary">
                    <Row label="Buyer" value={b.name} /><Row label="You sold" value={`${qty} USDT`} /><Row label="You received" value={ngn(o.ngn)} valueClass="text-green" />
                    <Row label="Rate" value={`${ngn(o.rate)} / USDT`} /><Row label="Escrow fee" value="₦0.00" /><Row label="Release time" value={`${Math.floor(releaseSecs / 60)} min ${releaseSecs % 60} s`} valueClass="text-green" />
                  </Panel>
                  <Panel title="Reputation updated">
                    <Row label="Completed orders" value={<NumberTicker value={me.orders + 1} />} /><Row label="Completion rate" value="99.4%" valueClass="text-green" /><Row label="Average release time" value="4 min 09 s" valueClass="text-green" />
                  </Panel>
                  <Button block size="lg" icon={Wallet} to="/wallet">Go to wallet</Button>
                  <Button block variant="secondary" icon={Plus} to="/p2p/offers/new">Top up this offer</Button>
                  <Button block variant="outline" icon={Download} onClick={receipt}>Download receipt</Button>
                </>
              )}
              {(o.status === 'cancelled' || o.status === 'disputed') && (
                <>
                  <Panel title="Order summary"><Row label="Buyer" value={b.name} /><Row label="USDT" value={`${qty} USDT`} /><Row label="NGN" value={ngn(o.ngn)} /><Row label="Rate" value={`${ngn(o.rate)} / USDT`} /></Panel>
                  <Button block to="/p2p/orders">My orders</Button>
                </>
              )}
            </div>
          </div>
        </m.div>
      </AnimatePresence>

      <Modal open={release} onClose={() => !busy && setRelease(false)} width={540}>
        <div className="-m-7 rounded-[20px] border border-red/60 p-7">
          <IconBox icon={TriangleAlert} tone="red" size={46} />
          <h3 className="mt-4 font-display text-[22px] font-bold">Release {qty} USDT to {b.name}?</h3>
          <p className="mt-2 text-sm text-ink-2">Only continue if {ngn(o.ngn)} has actually landed in your {myBank?.bank ?? 'GTBank'} account. This releases the reserved funds permanently and the order closes.</p>
          <div className="mt-5 rounded-[12px] border border-line bg-surface-2 p-4"><Checkbox checked={ack} onChange={setAck}><span className="text-ink">I confirm {ngn(o.ngn)} has settled in my account and the sender's name matches the buyer.</span></Checkbox></div>
          {bioOn ? <p className="mt-5 text-sm text-ink-2">You’ll confirm with {bioName()} when you release.</p> : <><p className="mt-5 mb-2.5 text-sm text-ink-2">Enter your transaction PIN to release</p>
          <OtpInput value={pin} onChange={setPin} mask size={64} autoFocus={false} /></>}
          <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setRelease(false)} disabled={busy}>Go back</Button><Button icon={CircleCheck} loading={busy} disabled={!ack || (!bioOn && pin.length < 6)} onClick={doRelease}>{bioOn ? 'Release with ' + bioName() : 'Release funds'}</Button></div>
        </div>
      </Modal>
      <Modal open={cancelModal} onClose={() => setCancelModal(false)}>
        <IconBox icon={XCircle} tone="red" size={46} />
        <h3 className="mt-4 font-display text-[22px] font-bold">Cancel this order?</h3>
        <p className="mt-2 text-sm text-ink-2">The buyer has not marked payment yet. Cancelling returns {qty} USDT to your available balance — frequent cancellations lower your completion rate.</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setCancelModal(false)}>Keep order</Button><Button variant="destructive" onClick={() => { cancelOrder(o.id); setCancelModal(false); toast('Order cancelled') }}>Cancel order</Button></div>
      </Modal>
      <Modal open={proofModal} onClose={() => setProofModal(false)} width={440}>
        <h3 className="font-display text-lg font-semibold">{o.proof}</h3>
        <div className="mt-4 rounded-[12px] border border-line bg-white p-5 font-mono text-[12px] leading-6 text-neutral-800">
          <p className="mb-2 font-bold">{b.bank.name.toUpperCase()} — TRANSFER RECEIPT</p>
          <p>Amount: NGN {o.ngn.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p><p>Sender: {b.name}</p><p>Beneficiary: Adeola Okafor</p><p>Narration: {o.id}</p><p>Date: {fmtDate(o.paidAt ?? Date.now())} {fmtTimeSec(o.paidAt ?? Date.now())}</p><p>Status: SUCCESSFUL</p>
        </div>
        <p className="mt-3 text-xs text-amber">A screenshot can be edited. Always check your own bank balance.</p>
      </Modal>
    </div>
  )
}

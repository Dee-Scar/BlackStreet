import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { confirmRelease } from '@/components/live/AppLock'
import {
  ArrowUp, BellRing, Check, CircleCheck, Clock, Eye, FileCheck2, Landmark, MessageCircle, MoreHorizontal, ReceiptText, Scale, SearchX, ShieldAlert, Star, Store, TriangleAlert, X, Ban,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp, type Order } from '@/store/app'
import { Avatar, Verified, useCountdown } from '@/components/ui'
import { NumberTicker } from '@/components/fx'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { sellerById, type Seller } from '@/data/p2p'
import { cn, downloadText, fmtDate, fmtTime, fmtTimeSec, mmss, ngn, sleep } from '@/lib/utils'
import { usdtFmt } from '@/pages/p2p/shared'
import { MDetails, MOrderSteps, MStatusGlyph, SlideToConfirm, mBtn } from './shared'

const MIN = 60_000
const SIM_PAY_MS = 14_000
const ACCEPT_KEY = (id: string) => `bs-accepted-${id}`

export default function MSellOrder() {
  const { id = '' } = useParams()
  const o = useApp((s) => s.orders.find((x) => x.id === id))
  const simulateBuyerPaid = useApp((s) => s.simulateBuyerPaid)
  const b = o ? sellerById(o.sellerId) : undefined
  // Orders opened more than 3 min ago, or already past "reserved", count as accepted
  const [accepted, setAccepted] = useState(() => !!o && (sessionStorage.getItem(ACCEPT_KEY(o.id)) === '1' || o.status !== 'reserved' || Date.now() - (o.reservedAt ?? 0) > 3 * MIN))
  useTitle(!o ? 'Order' : o.status === 'paid' ? 'Confirm payment' : o.status === 'completed' ? 'Order complete' : accepted ? `Order ${o.id}` : 'New order')
  const accept = () => { if (!o) return; sessionStorage.setItem(ACCEPT_KEY(o.id), '1'); setAccepted(true); toast.success('Order accepted', { description: `${b?.name} has been told to pay.` }) }

  // Simulated buyer payment once you've accepted
  useEffect(() => {
    if (!o || o.status !== 'reserved' || o.role !== 'seller' || !accepted) return
    const t = setTimeout(() => { simulateBuyerPaid(o.id); toast(`${b?.name} marked the order as paid`, { description: 'Check your bank account before releasing.' }) }, SIM_PAY_MS)
    return () => clearTimeout(t)
  }, [o?.status, o?.id, accepted]) // eslint-disable-line

  if (!o) return (
    <div>
      <MHeader back="/p2p/orders" title="Order" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Order not found</p></div>
    </div>
  )
  if (o.role === 'buyer') return <Navigate to={`/p2p/orders/${o.id}`} replace />
  if (!b) return null

  return (
    <AnimatePresence mode="wait">
      <m.div key={o.status + String(accepted)} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
        {o.status === 'reserved' && !accepted && <NewOrder o={o} b={b} onAccept={accept} />}
        {o.status === 'reserved' && accepted && <Waiting o={o} b={b} />}
        {o.status === 'paid' && <Confirm o={o} b={b} />}
        {o.status === 'completed' && <Released o={o} b={b} />}
        {(o.status === 'cancelled' || o.status === 'disputed' || o.status === 'refunded' || o.status === 'new') && <Closed o={o} b={b} />}
      </m.div>
    </AnimatePresence>
  )
}

function useCancel(o: Order, msg: string) {
  const cancelOrder = useApp((s) => s.cancelOrder)
  return () => { cancelOrder(o.id); toast(msg, { description: `${usdtFmt(o.qty)} USDT is back in your available balance.` }) }
}

/* ── M30.3 · New order ─────────────────────────────────────── */
function NewOrder({ o, b, onAccept }: { o: Order; b: Seller; onAccept: () => void }) {
  const left = useCountdown((o.reservedAt ?? o.createdAt) + 3 * MIN)
  const decline = useCancel(o, 'Order declined')
  const [menu, setMenu] = useState(false)
  const nav = useNavigate()
  return (
    <div>
      <MHeader back="/p2p/orders" title="New order" right={<MIconBtn icon={MoreHorizontal} label="More" className="border-0 bg-transparent" onClick={() => setMenu(true)} />} />
      <div className="flex items-center gap-3 rounded-[16px] border border-gold/30 bg-gold/[0.12] px-3.5 py-3">
        <m.span animate={{ rotate: [0, -12, 12, -8, 0] }} transition={{ repeat: Infinity, duration: 1.6, repeatDelay: 1.2 }} className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/25 text-gold"><BellRing className="size-[18px]" /></m.span>
        <div className="min-w-0 flex-1"><p className="text-[15px] font-semibold text-gold">A buyer opened an order</p><p className="text-xs text-gold/80">Accept within 3 minutes to protect your rating</p></div>
        <span className="font-mono text-[15px] font-semibold text-gold tabular-nums">{mmss(left)}</span>
      </div>
      <div className="mt-3 rounded-[18px] border border-line bg-surface px-4 py-5 text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Buyer is sending</p>
        <p className="mt-1.5 font-display text-[32px] leading-none font-bold tracking-[-0.02em] num">{ngn(o.ngn)}</p>
        <p className="mt-2 text-xs text-ink-3">for {usdtFmt(o.qty)} USDT at {ngn(o.rate)}</p>
      </div>
      <div className="mt-3 rounded-[16px] border border-line bg-surface p-4">
        <div className="flex items-center gap-3">
          <Avatar name={b.name} size={38} />
          <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="truncate">{b.name}</span>{b.verified && <Verified compact />}</p><p className="truncate text-xs text-ink-3">Tier 2 · {b.orders} trades · {b.completion}% completion</p></div>
        </div>
        <div className="mt-3.5 grid grid-cols-3 border-t border-line pt-3.5">
          {[[`${b.completion}%`, 'Completion'], [b.release.replace('~', ''), 'Avg pay'], [String(b.disputesOpened), 'Disputes']].map(([v, l], i) => (
            <div key={l} className={cn(i === 1 && 'text-center', i === 2 && 'text-right')}><p className="font-display text-[15px] font-bold">{v}</p><p className="text-[11px] text-ink-3">{l}</p></div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3.5 text-sm">
        <Landmark className="size-[18px] text-gold" /><span className="flex-1 font-medium">Paying by {o.method.toLowerCase()}</span><span className="text-xs text-ink-3">30 min window</span>
      </div>
      <MBottomAction>
        <button type="button" className={mBtn.ghost} onClick={decline}><X className="size-[18px]" />Decline</button>
        <button type="button" className={mBtn.gold} onClick={onAccept}><Check className="size-[18px]" />Accept order</button>
      </MBottomAction>
      <MSheet open={menu} onClose={() => setMenu(false)}>
        <button type="button" onClick={() => nav(`/messages?t=${b.id}`)} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3.5 text-[15px] font-medium active:bg-surface-2"><MessageCircle className="size-5" />Message buyer</button>
        <button type="button" onClick={() => { setMenu(false); decline() }} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3.5 text-[15px] font-medium text-red active:bg-surface-2"><X className="size-5" />Decline order</button>
      </MSheet>
    </div>
  )
}

/* ── M30.4 · Waiting for the buyer ─────────────────────────── */
function Waiting({ o, b }: { o: Order; b: Seller }) {
  const nav = useNavigate()
  const left = useCountdown(o.reservedAt! + 30 * MIN)
  const pct = Math.min(100, (left / (30 * 60)) * 100)
  const [sure, setSure] = useState(false)
  const cancel = useCancel(o, 'Order cancelled')
  return (
    <div>
      <MHeader back="/p2p/orders" title={`Order #${o.id}`} right={<MIconBtn icon={MessageCircle} label="Message buyer" className="border-0 bg-transparent" onClick={() => nav(`/messages?t=${b.id}`)} />} />
      <div className="mt-2"><MStatusGlyph tone="gold"><Clock className="size-9" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[22px] font-bold tracking-[-0.01em]">Waiting for the buyer to pay</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">Your {usdtFmt(o.qty).replace(/\.00$/, '')} USDT is locked in escrow until the order settles.</p>
      <MOrderSteps current={2} />
      <div className="rounded-[16px] border border-line bg-surface px-4 py-3.5">
        <div className="flex items-center justify-between text-[13px]"><span className="text-ink-2">Buyer payment window</span><span className="font-mono text-[15px] font-semibold text-gold tabular-nums">{mmss(left)}</span></div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full rounded-full bg-gold" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} /></div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-ink-3">If the window closes, escrow returns your USDT automatically.</p>
      </div>
      <MDetails className="mt-3" rows={[
        ['Buyer', b.name],
        ['You receive', ngn(o.ngn), 'text-green'],
        ['You release', `${usdtFmt(o.qty)} USDT`],
        ['Locked in escrow', `Yes · since ${fmtTime(o.reservedAt!)}`, 'text-gold'],
      ]} />
      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-red/30 bg-red/[0.08] p-3.5 text-xs leading-relaxed text-red">
        <ShieldAlert className="size-4 shrink-0" />Never release before the money lands in your bank account.
      </div>
      <MBottomAction>
        <button type="button" className={mBtn.ghost} onClick={() => nav(`/messages?t=${b.id}`)}><MessageCircle className="size-[18px]" />Message buyer</button>
        <button type="button" className={mBtn.ghost} onClick={() => setSure(true)}><X className="size-[18px]" />Cancel order</button>
      </MBottomAction>
      <MSheet open={sure} onClose={() => setSure(false)} title="Cancel this order?">
        <p className="text-sm leading-relaxed text-ink-2">{b.name} hasn't marked a payment yet. Cancelling returns your {usdtFmt(o.qty)} USDT immediately, but frequent cancellations lower your completion rate.</p>
        <div className="mt-5 flex gap-3"><button type="button" className={mBtn.ghost} onClick={() => setSure(false)}>Keep order</button><button type="button" className={cn(mBtn.gold, 'bg-red text-white')} onClick={() => { setSure(false); cancel() }}>Cancel order</button></div>
      </MSheet>
    </div>
  )
}

/* ── M30.5 · Review & release ──────────────────────────────── */
function Confirm({ o, b }: { o: Order; b: Seller }) {
  const nav = useNavigate()
  const confirmReceipt = useApp((s) => s.confirmReceipt)
  const [checks, setChecks] = useState([false, false, false])
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tries, setTries] = useState(0)
  const all = checks.every(Boolean)
  const items = ['Money is credited in your bank app', `Amount matches ${ngn(o.ngn)} exactly`, `Sender name matches ${b.bank.account.split(' ').slice(0, 2).join(' ')}`]
  const release = async () => {
    if (!(await confirmRelease())) { setTries((n) => n + 1); return }
    setBusy(true)
    await sleep(1100)
    confirmReceipt(o.id)
    toast.success('USDT released', { description: `${ngn(o.ngn)} is now in your available balance.` })
  }
  return (
    <div>
      <MHeader back="/p2p/orders" title="Confirm payment" right={<MIconBtn icon={MessageCircle} label="Message buyer" className="border-0 bg-transparent" onClick={() => nav(`/messages?t=${b.id}`)} />} />
      <div className="flex items-center gap-2.5 rounded-[14px] border border-blue/30 bg-blue/[0.1] px-3.5 py-3 text-[13px] font-medium text-blue">
        <BellRing className="size-4 shrink-0" />Buyer marked this order as paid at {fmtTime(o.paidAt!)}
      </div>
      <MOrderSteps current={3} />
      <div className="rounded-[16px] border border-line bg-surface p-4">
        <p className="font-display text-[15px] font-semibold">Before you release</p>
        <div className="mt-3 space-y-3">
          {items.map((t, i) => (
            <button key={t} type="button" onClick={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))} className="flex w-full items-center gap-3 text-left text-[13px]">
              <span className={cn('grid size-5 shrink-0 place-items-center rounded-[6px] border transition-colors', checks[i] ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface-3')}>{checks[i] && <Check className="size-3.5" strokeWidth={3} />}</span>
              <span className={checks[i] ? 'text-ink' : 'text-ink-3'}>{t}</span>
            </button>
          ))}
        </div>
      </div>
      {o.proof && (
        <button type="button" onClick={() => setPreview(true)} className="mt-3 flex w-full items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3.5 text-left">
          <span className="grid size-10 place-items-center rounded-[10px] bg-green/15 text-green"><FileCheck2 className="size-[18px]" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">Buyer receipt · {o.proof}</span><span className="block text-xs text-ink-3">Uploaded {fmtTime(o.paidAt!)} · tap to preview</span></span>
          <Eye className="size-[18px] text-ink-3" />
        </button>
      )}
      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-red/30 bg-red/[0.08] p-3.5 text-xs leading-relaxed text-red">
        <TriangleAlert className="size-4 shrink-0" />Releasing is final. Screenshots are not proof — check your bank balance.
      </div>
      <MBottomAction className="pb-1">
        <div className="w-full">
          <SlideToConfirm key={all + '-' + tries} tone="green" disabled={!all || busy} busyLabel="Releasing…" label={all ? `Slide to release ${usdtFmt(o.qty).replace(/\.00$/, '')} USDT` : 'Tick all checks to release'} onConfirm={release} />
          <button type="button" onClick={() => nav(`/disputes/new/${o.id}`)} className="mt-3 w-full text-center text-[13px] font-medium text-red">I haven't received the money — raise dispute</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-8" />
      <MSheet open={preview} onClose={() => setPreview(false)} title={o.proof}>
        <div className="rounded-[14px] border border-line bg-white p-5 font-mono text-[12px] leading-relaxed text-neutral-800">
          <p className="font-bold">TRANSFER SUCCESSFUL</p>
          <p className="mt-2">Amount: {ngn(o.ngn)}</p><p>To: {b.bank.account}</p><p>Narration: {o.id}</p><p>Date: {fmtDate(o.paidAt!)} {fmtTimeSec(o.paidAt!)}</p>
          <p className="mt-3 text-[10px] text-neutral-500">Simulated receipt — always confirm in your own bank app.</p>
        </div>
      </MSheet>
    </div>
  )
}

/* ── M30.6 · Released ──────────────────────────────────────── */
function Released({ o, b }: { o: Order; b: Seller }) {
  const nav = useNavigate()
  const available = useApp((s) => s.wallet.available)
  const receipt = () => downloadText(`${o.id}-receipt.txt`, ['BLACKSTREET — P2P SELL RECEIPT (SIMULATED)', '', `Order: ${o.id}`, `Buyer: ${b.name}`, `Sold: ${usdtFmt(o.qty)} USDT`, `Received: ${ngn(o.ngn)}`, `Rate: ${ngn(o.rate)} / USDT`, `Completed: ${o.completedAt ? `${fmtDate(o.completedAt)} ${fmtTimeSec(o.completedAt)}` : '-'}`].join('\n'))
  return (
    <div>
      <div className="flex justify-end pt-[max(14px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav('/p2p/orders')} /></div>
      <div className="mt-6"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[24px] font-bold tracking-[-0.01em]">Order complete</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">You released {usdtFmt(o.qty).replace(/\.00$/, '')} USDT and {ngn(o.ngn, 0)} settled to your wallet.</p>
      <MOrderSteps current={4} />
      <div className="rounded-[16px] border border-line bg-surface p-4">
        <div className="flex items-start justify-between gap-2">
          <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3 uppercase">NGN balance</p><p className="mt-1 font-display text-[24px] font-bold num"><NumberTicker value={available} format={(n) => ngn(n)} /></p></div>
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-green/15 px-2.5 py-1 text-xs font-semibold text-green"><ArrowUp className="size-3" />{ngn(o.ngn, 0).replace('₦', '+₦')}</span>
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-[13px] text-ink-2">
          <Star className="size-4 text-gold" /><span className="flex-1">{o.feedback === 'negative' ? `${b.name} left feedback` : `${b.name} rated you 5 stars`}</span><span className="font-semibold text-gold">{(99.2).toFixed(1)}%</span>
        </div>
      </div>
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" className={mBtn.gold} onClick={() => nav('/p2p/orders')}><Store className="size-[18px]" />Back to my offers</button>
          <button type="button" className={mBtn.ghost} onClick={receipt}><ReceiptText className="size-[18px]" />View receipt</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />
    </div>
  )
}

function Closed({ o, b }: { o: Order; b: Seller }) {
  const nav = useNavigate()
  const disputed = o.status === 'disputed'
  return (
    <div>
      <MHeader back="/p2p/orders" title={`Order #${o.id}`} />
      <div className="mt-4"><MStatusGlyph tone="red">{disputed ? <Scale className="size-9" /> : <Ban className="size-9" />}</MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[22px] font-bold">{disputed ? 'This order is under dispute' : 'Order cancelled'}</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">{disputed ? `Your ${usdtFmt(o.qty)} USDT stays frozen until a moderator decides.` : `Your ${usdtFmt(o.qty)} USDT returned to your available balance.`}</p>
      <MDetails className="mt-6" rows={[['Buyer', b.name], ['Amount', ngn(o.ngn)], ['USDT', `${usdtFmt(o.qty)} USDT`], ['Order ID', o.id, 'font-mono']]} />
      <MBottomAction>
        {disputed && o.disputeId
          ? <button type="button" className={mBtn.gold} onClick={() => nav(`/disputes/${o.disputeId}`)}><Scale className="size-[18px]" />View dispute</button>
          : <button type="button" className={mBtn.gold} onClick={() => nav('/p2p/orders')}><Store className="size-[18px]" />Back to my offers</button>}
      </MBottomAction>
    </div>
  )
}

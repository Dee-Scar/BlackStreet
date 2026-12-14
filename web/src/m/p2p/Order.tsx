import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  ArrowRight, Ban, Check, CircleCheck, Clock, Copy, Eye, FileCheck2, Hourglass, Lock, MessageCircle, MoreHorizontal, Paperclip, Scale,
  SearchX, Share2, ShieldAlert, Star, TriangleAlert, Wallet, X, XCircle, ChevronRight, UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp, type Order } from '@/store/app'
import { Avatar, useCountdown } from '@/components/ui'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { sellerById, type Seller } from '@/data/p2p'
import { cn, copy as copyText, downloadText, fmtDate, fmtTime, fmtTimeSec, mmss, ngn } from '@/lib/utils'
import { usdtFmt } from '@/pages/p2p/shared'
import { MDetails, MOrderSteps, MStatusGlyph, mBtn } from './shared'

const MIN = 60_000
const SIM_CONFIRM_MS = 18_000

export default function MOrder() {
  const { id = '' } = useParams()
  const o = useApp((s) => s.orders.find((x) => x.id === id))
  const confirmReceipt = useApp((s) => s.confirmReceipt)
  const s = o ? sellerById(o.sellerId) : undefined
  const [showPay, setShowPay] = useState(false)
  useTitle(!o ? 'Order' : o.status === 'reserved' && showPay ? 'Pay merchant' : `Order ${o.id}`)

  // Simulated merchant confirmation after you mark the order as paid (mirrors desktop)
  useEffect(() => {
    if (!o || o.status !== 'paid' || o.role !== 'buyer') return
    const due = Math.max((o.paidAt ?? Date.now()) + SIM_CONFIRM_MS, Date.now() + 6000)
    const t = setTimeout(() => { confirmReceipt(o.id); toast.success(`${s?.name} released your USDT`, { description: `${usdtFmt(o.qty)} USDT is in your wallet.` }) }, due - Date.now())
    return () => clearTimeout(t)
  }, [o?.status, o?.id]) // eslint-disable-line

  if (!o) return (
    <div>
      <MHeader back="/p2p/orders" title="Order" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Order not found</p><p className="mt-1 text-sm text-ink-3">It may belong to another account.</p></div>
    </div>
  )
  if (o.role === 'seller') return <Navigate to={`/p2p/sell/${o.id}`} replace />
  if (!s) return null

  const key = o.status + String(showPay)
  return (
    <AnimatePresence mode="wait">
      <m.div key={key} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
        {o.status === 'reserved' && !showPay && <Escrow o={o} s={s} onPay={() => setShowPay(true)} />}
        {o.status === 'reserved' && showPay && <Pay o={o} s={s} onBack={() => setShowPay(false)} />}
        {o.status === 'paid' && <Awaiting o={o} s={s} />}
        {o.status === 'completed' && <Complete o={o} s={s} />}
        {(o.status === 'cancelled' || o.status === 'disputed' || o.status === 'refunded' || o.status === 'new') && <Closed o={o} s={s} />}
      </m.div>
    </AnimatePresence>
  )
}

/* ── M29.5 · Escrow reserved ───────────────────────────────── */
function Escrow({ o, s, onPay }: { o: Order; s: Seller; onPay: () => void }) {
  const nav = useNavigate()
  const cancelOrder = useApp((st) => st.cancelOrder)
  const [menu, setMenu] = useState(false)
  const [cancel, setCancel] = useState(false)
  const doCancel = () => { cancelOrder(o.id); setCancel(false); toast('Order cancelled', { description: 'The reservation was released. No money moved.' }) }
  return (
    <div>
      <MHeader back="/p2p" title={`Order #${o.id}`} right={<MIconBtn icon={MoreHorizontal} label="More" className="border-0 bg-transparent" onClick={() => setMenu(true)} />} />
      <div className="mt-4"><MStatusGlyph tone="gold"><Lock className="size-9" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[23px] font-bold tracking-[-0.01em]">{usdtFmt(o.qty).replace(/\.00$/, '')} USDT is locked in escrow</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">Reserved by our authorised financial partner — simulated here. Pay within the window to claim it.</p>
      <MOrderSteps current={1} />
      <MDetails rows={[
        ['You pay', ngn(o.ngn)],
        ['You receive', `${usdtFmt(o.qty)} USDT`, 'text-green'],
        ['Merchant', s.name],
        ['Order ID', o.id, 'font-mono'],
      ]} />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" className={mBtn.gold} onClick={onPay}><ArrowRight className="size-[18px]" />View payment instructions</button>
          <button type="button" className={mBtn.ghost} onClick={() => setCancel(true)}><X className="size-[18px]" />Cancel order</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />

      <MSheet open={menu} onClose={() => setMenu(false)}>
        <div className="space-y-1">
          {[[MessageCircle, 'Message merchant', () => nav(`/messages?t=${s.id}`)], [UserRound, 'View merchant profile', () => nav(`/p2p/sellers/${s.id}`)], [Copy, 'Copy order ID', () => { copyText(o.id); toast.success('Copied', { description: o.id }) }], [XCircle, 'Cancel order', () => setCancel(true)]].map(([I, l, f]) => {
            const Icon = I as typeof Copy
            return (
              <button key={l as string} type="button" onClick={() => { setMenu(false); (f as () => void)() }} className={cn('flex w-full items-center gap-3 rounded-[12px] px-2 py-3.5 text-left text-[15px] font-medium active:bg-surface-2', l === 'Cancel order' && 'text-red')}>
                <Icon className="size-5" />{l as string}<ChevronRight className="ml-auto size-4 text-ink-3" />
              </button>
            )
          })}
        </div>
      </MSheet>
      <MSheet open={cancel} onClose={() => setCancel(false)} title="Cancel this order?">
        <p className="text-sm leading-relaxed text-ink-2">You haven't paid yet, so cancelling is free. {s.name}'s {usdtFmt(o.qty)} USDT returns to their balance immediately.</p>
        <div className="mt-5 flex gap-3"><button type="button" className={mBtn.ghost} onClick={() => setCancel(false)}>Keep order</button><button type="button" className={cn(mBtn.gold, 'bg-red text-white')} onClick={doCancel}>Cancel order</button></div>
      </MSheet>
    </div>
  )
}

/* ── M29.6 · Payment instructions ──────────────────────────── */
function Pay({ o, s, onBack }: { o: Order; s: Seller; onBack: () => void }) {
  const nav = useNavigate()
  const markPaid = useApp((st) => st.markPaid)
  const left = useCountdown(o.reservedAt! + 30 * MIN)
  const [confirm, setConfirm] = useState(false)
  const [proof, setProof] = useState<string>()
  const [sent, setSent] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const copy = (t: string) => { copyText(t); toast.success('Copied', { description: t }) }
  const doPaid = () => { markPaid(o.id, proof); setConfirm(false); toast.success('Marked as paid', { description: `${s.name} has been asked to release your USDT.` }) }
  const urgent = left < 180
  return (
    <div>
      <MHeader back={onBack} title="Pay merchant" right={<MIconBtn icon={MessageCircle} label="Chat with merchant" className="border-0 bg-transparent" onClick={() => nav(`/messages?t=${s.id}`)} />} />
      <div className={cn('rounded-[18px] border px-4 py-4 text-center', urgent ? 'border-red/40 bg-red/[0.08]' : 'border-gold/30 bg-[linear-gradient(180deg,#d5ad6229,#d5ad620d)]')}>
        <p className={cn('flex items-center justify-center gap-2.5 font-mono text-[30px] font-semibold tabular-nums', urgent ? 'text-red' : 'text-gold')}><Clock className="size-5" />{mmss(left).replace(':', ' : ')}</p>
        <p className={cn('mt-1 text-xs leading-relaxed', urgent ? 'text-red/90' : 'text-gold/90')}>Transfer the exact amount before the timer ends or the order auto-cancels.</p>
      </div>
      <MOrderSteps current={2} />
      <div className="flex items-center justify-between rounded-[16px] border border-line bg-surface px-4 py-3.5">
        <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Exact amount</p><p className="mt-0.5 font-display text-[22px] font-bold num">{ngn(o.ngn)}</p></div>
        <button type="button" onClick={() => copy(o.ngn.toFixed(2))} className="flex items-center gap-1.5 rounded-[10px] bg-gold px-3 py-2 text-sm font-semibold text-on-gold active:scale-95"><Copy className="size-4" />Copy</button>
      </div>
      <div className="mt-3 rounded-[16px] border border-line bg-surface px-4">
        {[['Bank', s.bank.name, false], ['Account number', s.bank.number.replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3'), true], ['Account name', s.bank.account, false], ['Narration', o.id, true]].map(([l, v, mono], i) => (
          <div key={l as string} className={cn('flex items-center gap-2 py-3.5 text-[13px]', i > 0 && 'border-t border-line')}>
            <span className="text-ink-3">{l as string}</span>
            <span className={cn('ml-auto min-w-0 truncate text-right font-medium', mono && 'font-mono')}>{v as string}</span>
            <button type="button" aria-label={`Copy ${l}`} onClick={() => copy(l === 'Account number' ? s.bank.number : (v as string))} className="grid size-6 shrink-0 place-items-center text-gold"><Copy className="size-3.5" /></button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-red/30 bg-red/[0.08] p-3.5 text-xs leading-relaxed text-red">
        <TriangleAlert className="size-4 shrink-0" />Never mention crypto in the narration. Banks flag and freeze those transfers.
      </div>
      <MBottomAction><button type="button" className={mBtn.gold} onClick={() => { setSent(false); setConfirm(true) }}><Check className="size-[18px]" />I have made payment</button></MBottomAction>

      <MSheet open={confirm} onClose={() => setConfirm(false)} title="Confirm your payment">
        <p className="text-sm leading-relaxed text-ink-2">Only continue once your bank shows the transfer of <span className="font-semibold text-ink">{ngn(o.ngn)}</span> to {s.bank.account}. Marking early is the most common cause of disputes.</p>
        <input ref={file} type="file" accept="image/*,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setProof(f.name) }} />
        <button type="button" onClick={() => file.current?.click()} className={cn('mt-4 flex w-full items-center gap-3 rounded-[14px] border border-dashed px-3.5 py-3 text-left', proof ? 'border-green/50 bg-green/[0.06]' : 'border-line-strong bg-surface-2')}>
          <span className={cn('grid size-10 place-items-center rounded-[10px]', proof ? 'bg-green/15 text-green' : 'bg-surface-3 text-ink-2')}>{proof ? <FileCheck2 className="size-[18px]" /> : <Paperclip className="size-[18px]" />}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{proof ?? 'Attach payment receipt'}</span><span className="block text-xs text-ink-3">{proof ? 'Tap to replace' : 'Optional · speeds up release'}</span></span>
        </button>
        <label className="mt-4 flex items-start gap-3 text-sm text-ink-2">
          <input type="checkbox" checked={sent} onChange={(e) => setSent(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-gold)]" />
          I sent the exact amount from an account in my own name, with only the order ID as narration.
        </label>
        <div className="mt-5 flex gap-3"><button type="button" className={mBtn.ghost} onClick={() => setConfirm(false)}>Not yet</button><button type="button" disabled={!sent} className={mBtn.gold} onClick={doPaid}>Yes, I've paid</button></div>
        <button type="button" onClick={() => { setConfirm(false); nav(`/messages?t=${s.id}`) }} className="mt-3 w-full text-center text-[13px] font-medium text-gold">Having trouble? Message {s.name}</button>
      </MSheet>
    </div>
  )
}

/* ── M29.7 · Awaiting release ──────────────────────────────── */
function Awaiting({ o, s }: { o: Order; s: Seller }) {
  const nav = useNavigate()
  const due = o.paidAt! + 15 * MIN
  const left = useCountdown(due)
  const pct = Math.min(100, Math.max(0, (left / (15 * 60)) * 100))
  return (
    <div>
      <MHeader back="/p2p" title={`Order #${o.id}`} />
      <div className="mt-4"><MStatusGlyph tone="blue"><Hourglass className="size-9" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[22px] font-bold tracking-[-0.01em]">Payment sent — awaiting release</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">{s.name} has 15 minutes to confirm and release your USDT.</p>
      <MOrderSteps current={3} />
      <div className="rounded-[16px] border border-line bg-surface px-4 py-3.5">
        <div className="flex items-center justify-between text-[13px]"><span className="text-ink-2">Merchant response window</span><span className="font-mono text-[15px] font-semibold text-blue tabular-nums">{mmss(left)}</span></div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full rounded-full bg-blue" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} /></div>
      </div>
      <button type="button" onClick={() => nav(`/messages?t=${s.id}`)} className="mt-3 block w-full rounded-[16px] border border-line bg-surface p-4 text-left">
        <div className="flex items-center gap-3">
          <Avatar name={s.name} size={32} />
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{s.name}</p><p className="text-xs text-green">Online · typing<m.span animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1.2 }}>…</m.span></p></div>
          <ChevronRight className="size-4 text-ink-3" />
        </div>
        <div className="mt-3 rounded-[14px] bg-surface-3 px-3.5 py-3">
          <p className="text-[14px] leading-relaxed">Got it, confirming with my bank now. Give me two minutes.</p>
          <p className="mt-1 text-right font-mono text-[10px] text-ink-3">{fmtTime(o.paidAt! + 40_000)}</p>
        </div>
      </button>
      {o.proof && (
        <div className="mt-3 flex items-center gap-3 rounded-[16px] border border-line bg-surface px-4 py-3.5">
          <span className="grid size-10 place-items-center rounded-[10px] bg-green/15 text-green"><FileCheck2 className="size-[18px]" /></span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{o.proof}</p><p className="text-xs text-ink-3">Uploaded {fmtTime(o.paidAt!)}</p></div>
          <Eye className="size-[18px] text-ink-3" />
        </div>
      )}
      <MBottomAction>
        <button type="button" className={mBtn.ghost} onClick={() => nav(`/messages?t=${s.id}`)}><MessageCircle className="size-[18px]" />Message</button>
        <button type="button" className={mBtn.ghost} onClick={() => nav(`/disputes/new/${o.id}`)}><ShieldAlert className="size-[18px]" />Raise dispute</button>
      </MBottomAction>
    </div>
  )
}

/* ── M29.8 · Complete ──────────────────────────────────────── */
function Complete({ o, s }: { o: Order; s: Seller }) {
  const nav = useNavigate()
  const rateOrder = useApp((st) => st.rateOrder)
  const [stars, setStars] = useState(o.feedback === 'positive' ? 5 : o.feedback === 'negative' ? 2 : 0)
  const mins = Math.max(1, Math.round(((o.completedAt ?? Date.now()) - o.createdAt) / MIN))
  const rate = (n: number) => { setStars(n); rateOrder(o.id, n >= 4 ? 'positive' : 'negative'); toast.success('Thanks for the rating', { description: `Your feedback for ${s.name} was recorded.` }) }
  const share = async () => {
    const text = `BlackStreet P2P receipt (simulated)\nOrder ${o.id}\nPaid ${ngn(o.ngn)}\nReceived ${usdtFmt(o.qty)} USDT\nMerchant ${s.name}\nCompleted ${o.completedAt ? `${fmtDate(o.completedAt)} ${fmtTimeSec(o.completedAt)}` : ''}`
    if (navigator.share) { try { await navigator.share({ title: `Receipt ${o.id}`, text }) } catch { /* dismissed */ } }
    else downloadText(`${o.id}-receipt.txt`, text)
  }
  return (
    <div>
      <div className="flex justify-end pt-[max(14px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav('/wallet')} /></div>
      <div className="mt-4"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[24px] font-bold tracking-[-0.01em]">{usdtFmt(o.qty).replace(/\.00$/, '')} USDT released</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">Escrow completed in {mins} minute{mins === 1 ? '' : 's'}. The funds are in your wallet.</p>
      <MOrderSteps current={4} />
      <MDetails rows={[
        ['You paid', ngn(o.ngn)],
        ['You received', `${usdtFmt(o.qty)} USDT`, 'text-green'],
        ['Merchant', s.name],
        ['Completed', o.completedAt ? `${fmtDate(o.completedAt)}, ${fmtTime(o.completedAt)}` : '—'],
        ['Order ID', o.id, 'font-mono'],
      ]} />
      <div className="mt-3 rounded-[16px] border border-line bg-surface px-4 py-4 text-center">
        <p className="text-sm font-medium">How was trading with {s.name}?</p>
        <div className="mt-3 flex justify-center gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <m.button key={n} type="button" whileTap={{ scale: 0.8 }} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => rate(n)}>
              <Star className={cn('size-7 transition-colors', n <= stars ? 'text-gold' : 'text-ink-3')} fill={n <= stars ? 'currentColor' : 'none'} strokeWidth={1.6} />
            </m.button>
          ))}
        </div>
      </div>
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" className={mBtn.gold} onClick={() => nav('/wallet')}><Wallet className="size-[18px]" />Back to wallet</button>
          <button type="button" className={mBtn.ghost} onClick={share}><Share2 className="size-[18px]" />Share receipt</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />
    </div>
  )
}

/* ── Cancelled / disputed ─────────────────────────────────── */
function Closed({ o, s }: { o: Order; s: Seller }) {
  const nav = useNavigate()
  const disputed = o.status === 'disputed'
  return (
    <div>
      <MHeader back="/p2p/orders" title={`Order #${o.id}`} />
      <div className="mt-4"><MStatusGlyph tone="red">{disputed ? <Scale className="size-9" /> : <Ban className="size-9" />}</MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[22px] font-bold">{disputed ? 'This order is under dispute' : 'Order cancelled'}</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">{disputed ? `The reserved ${usdtFmt(o.qty)} USDT is frozen until a moderator decides.` : 'The reservation was released and no money moved.'}</p>
      <MDetails className="mt-6" rows={[
        ['Amount', ngn(o.ngn)],
        ['USDT', `${usdtFmt(o.qty)} USDT`],
        ['Merchant', s.name],
        [disputed ? 'Opened' : 'Cancelled', o.cancelledAt ? `${fmtDate(o.cancelledAt)}, ${fmtTime(o.cancelledAt)}` : fmtDate(o.createdAt)],
        ['Order ID', o.id, 'font-mono'],
      ]} />
      <MBottomAction>
        {disputed && o.disputeId
          ? <button type="button" className={mBtn.gold} onClick={() => nav(`/disputes/${o.disputeId}`)}><Scale className="size-[18px]" />View dispute</button>
          : <button type="button" className={mBtn.gold} onClick={() => nav('/p2p')}><ArrowRight className="size-[18px]" />Back to market</button>}
      </MBottomAction>
    </div>
  )
}

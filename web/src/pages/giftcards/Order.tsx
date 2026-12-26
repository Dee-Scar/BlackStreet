import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowUp, Check, CircleCheck, Clock, Gift, Lock, MessageCircle, ScanSearch, ShieldCheck, Wallet, X, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices } from '@/store/services'
import { BackLink, Button, Modal, Row } from '@/components/ui'
import { cn, fmtTime, ngn } from '@/lib/utils'
import { VERIFY_MS } from '@/m/giftcards/Order'

type St = 'done' | 'active' | 'todo'

/** 15.3 — Gift cards · Escrow review & payout (desktop) */
export default function GiftOrderDesktop() {
  const { id } = useParams()
  const nav = useNavigate()
  const o = useServices((s) => s.giftOrders.find((x) => x.id === id))
  const settle = useServices((s) => s.settleGift)
  const cancel = useServices((s) => s.cancelGift)
  const wallet = useApp((s) => s.wallet.available)
  const [now, setNow] = useState(Date.now())
  const [sure, setSure] = useState(false)
  const card = o ? `${o.brand} ${o.country === 'United States' ? 'USA' : o.country}` : ''
  useTitle(o ? `Order ${o.id}` : 'Gift card order', o ? `${card} · $${o.usd} · escrow protected` : undefined)

  useEffect(() => {
    if (!o || o.status !== 'verifying') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    const s = setTimeout(() => settle(o.id), Math.max(0, o.createdAt + VERIFY_MS - Date.now()))
    return () => { clearInterval(t); clearTimeout(s) }
  }, [o, settle])
  if (!o) return <Navigate to="/giftcards" replace />

  const pct = Math.min(1, (now - o.createdAt) / VERIFY_MS)
  const minsLeft = Math.max(1, Math.ceil((1 - pct) * 8))
  const st = o.status
  const head = {
    verifying: { I: ScanSearch, tone: 'border-gold/60 bg-gold/10 text-gold', title: 'Verifying your card', body: `${ngn(o.ngn, 0)} is reserved in escrow while we confirm the balance with ${o.brand}.`, pill: ['bg-amber/15 text-amber', `Verifying · ~${minsLeft} min`] },
    paid: { I: CircleCheck, tone: 'border-green/60 bg-green/10 text-green', title: 'Card verified and paid', body: `${ngn(o.ngn, 0)} was released from escrow to your wallet.`, pill: ['bg-green/15 text-green', 'Paid'] },
    rejected: { I: XCircle, tone: 'border-red/60 bg-red/10 text-red', title: 'Sale cancelled', body: `Nothing was taken from you. The buyer’s ${ngn(o.ngn, 0)} was returned from escrow.`, pill: ['bg-red/15 text-red', 'Cancelled'] },
  }[st]
  const steps: [string, string, St][] = [
    ['Card submitted', `Today, ${fmtTime(o.createdAt)}`, 'done'],
    ['Buyer naira reserved in escrow', `Today, ${fmtTime(o.createdAt)}`, 'done'],
    [`Balance check with ${o.brand}`, st === 'verifying' ? `In progress · ~${minsLeft} min remaining` : st === 'paid' ? `Passed · ${fmtTime(o.paidAt ?? now)}` : 'Stopped', st === 'verifying' ? 'active' : st === 'paid' ? 'done' : 'todo'],
    ['Escrow released to your wallet', st === 'paid' ? `${ngn(o.ngn, 0)} · ${fmtTime(o.paidAt ?? now)}` : st === 'rejected' ? 'Refunded to buyer' : 'Pending', st === 'paid' ? 'done' : 'todo'],
  ]

  return (
    <div>
      <BackLink to="/giftcards">Back to gift cards</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_400px] gap-6">
        <section className="card self-start p-7">
          <div className="flex items-start gap-4 border-b border-line pb-6">
            <m.span initial={{ scale: 0.7 }} animate={{ scale: 1 }} className={cn('grid size-14 shrink-0 place-items-center rounded-full border-2', head.tone)}>
              {st === 'verifying' ? <m.span animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}><head.I className="size-6" /></m.span> : <head.I className="size-6" />}
            </m.span>
            <div className="min-w-0 flex-1"><h2 className="font-display text-[22px] font-bold">{head.title}</h2><p className="mt-1 text-sm text-ink-3">{head.body}</p></div>
            <span className={cn('flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', head.pill[0])}><Clock className="size-3.5" />{head.pill[1]}</span>
          </div>
          <ol>
            {steps.map(([t, s, k], i) => (
              <li key={t} className={cn('flex items-center gap-4 py-4', i > 0 && 'border-t border-line')}>
                <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', k === 'done' ? 'bg-green/15 text-green' : k === 'active' ? 'bg-gold/15 text-gold' : 'bg-surface-3 text-ink-3')}>
                  {k === 'done' ? <Check className="size-4" strokeWidth={2.5} /> : k === 'active' ? <ScanSearch className="size-4" /> : <Wallet className="size-4" />}
                </span>
                <span className="min-w-0 flex-1"><span className={cn('block text-[15px] font-semibold', k === 'todo' && 'text-ink-3')}>{t}</span><span className="block text-xs text-ink-3">{s}</span></span>
                <span className="font-mono text-xs text-ink-3">0{i + 1}</span>
              </li>
            ))}
          </ol>
          {st === 'verifying' && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full rounded-full bg-gold" animate={{ width: `${pct * 100}%` }} transition={{ ease: 'linear', duration: 1 }} /></div>}
        </section>

        <div className="space-y-4">
          <section className="card px-5 pt-4 pb-2">
            <h3 className="border-b border-line pb-3 font-display text-[16px] font-semibold">Order details</h3>
            <Row label="Brand" value={`${card} · ${o.form.toLowerCase()}`} />
            <Row label="Card value" value={`$${o.usd.toFixed(2)}`} />
            <Row label="Rate" value={`${ngn(o.rate, 0)} / $1`} valueClass="font-mono" />
            <Row label={st === 'paid' ? 'You received' : 'You receive'} value={ngn(o.ngn)} valueClass={st === 'rejected' ? 'text-ink-3 line-through' : 'text-green'} />
            <Row label="Order ID" value={o.id} valueClass="font-mono" />
          </section>
          {st === 'verifying' && <div className="flex gap-3 rounded-[14px] border border-gold/30 bg-gold/[0.07] px-4 py-3.5 text-[13px] leading-relaxed text-gold"><Lock className="mt-0.5 size-4 shrink-0" />{ngn(o.ngn, 0)} held by an appropriately authorised financial partner. Neither you nor the buyer can move it until verification completes. Simulated here.</div>}
          {st === 'paid' && (
            <section className="card flex items-center gap-3 p-4">
              <span className="grid size-10 place-items-center rounded-[10px] bg-gold/12 text-gold"><Wallet className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block text-xs text-ink-3">NGN wallet · simulated</span><span className="block font-display text-[17px] font-bold num">{ngn(wallet)}</span></span>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2.5 py-1 text-xs font-semibold text-green"><ArrowUp className="size-3" />+{ngn(o.ngn, 0)}</span>
            </section>
          )}
          {st === 'paid' ? (
            <>
              <Button block size="lg" icon={Wallet} onClick={() => nav('/wallet')}>Go to wallet</Button>
              <Button block variant="outline" icon={Gift} onClick={() => nav('/giftcards/sell')}>Sell another card</Button>
            </>
          ) : st === 'rejected' ? (
            <Button block size="lg" icon={Gift} onClick={() => nav('/giftcards/sell')}>Sell a card</Button>
          ) : (
            <>
              <Button block variant="outline" icon={MessageCircle} onClick={() => nav('/messages?t=support')}>Message verifier</Button>
              <Button block variant="destructive" icon={X} onClick={() => setSure(true)}>Cancel sale</Button>
            </>
          )}
        </div>
      </div>

      <Modal open={sure} onClose={() => setSure(false)} width={460}>
        <h3 className="font-display text-[20px] font-bold">Cancel this sale?</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">We stop the balance check and return the buyer’s {ngn(o.ngn, 0)} from escrow. Your card is not charged and you can sell it again later.</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button variant="outline" icon={ShieldCheck} onClick={() => setSure(false)}>Keep verifying</Button>
          <Button variant="destructive" onClick={() => { cancel(o.id); setSure(false); toast('Sale cancelled', { description: 'The buyer has been refunded.' }) }}>Cancel sale</Button>
        </div>
      </Modal>
    </div>
  )
}

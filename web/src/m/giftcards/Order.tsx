import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowUp, Check, CircleCheck, Gift, Loader, MessageCircle, ScanSearch, Wallet, X } from 'lucide-react'
import { MBottomAction, MHeader, MIconBtn } from '@/components/mobile'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'
import { OfferProgress } from '@/m/p2p/CreateOffer'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices } from '@/store/services'
import { cn, fmtTime, ngn } from '@/lib/utils'

export const VERIFY_MS = 25_000 // simulated balance check

/** M42.4 Escrow review → M42.6 Sold & paid */
export default function GiftOrder() {
  const { id } = useParams()
  const nav = useNavigate()
  const o = useServices((s) => s.giftOrders.find((x) => x.id === id))
  const settle = useServices((s) => s.settleGift)
  const wallet = useApp((s) => s.wallet.available)
  const [now, setNow] = useState(Date.now())
  useTitle(o ? `Order #${o.id}` : 'Gift card order')

  useEffect(() => {
    if (!o || o.status !== 'verifying') return
    const t = setInterval(() => setNow(Date.now()), 1000)
    const due = o.createdAt + VERIFY_MS - Date.now()
    const s = setTimeout(() => settle(o.id), Math.max(0, due))
    return () => { clearInterval(t); clearTimeout(s) }
  }, [o, settle])

  if (!o) return <Navigate to="/giftcards" replace />
  if (o.status === 'rejected') return (
    <div>
      <MHeader title={`Order #${o.id}`} back="/giftcards" />
      <div className="mt-4"><MStatusGlyph tone="red"><X className="size-10" /></MStatusGlyph></div>
      <h2 className="mt-5 text-center font-display text-[24px] font-bold">Sale cancelled</h2>
      <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm text-ink-2">Nothing was taken from you. The buyer’s {ngn(o.ngn, 0)} was returned from escrow.</p>
      <MBottomAction><button type="button" onClick={() => nav('/giftcards/sell')} className={mBtn.gold}><Gift className="size-[18px]" />Sell a card</button></MBottomAction>
    </div>
  )
  const card = `${o.brand} ${o.country === 'United States' ? 'USA' : o.country}`

  if (o.status === 'paid') {
    const mins = Math.max(1, Math.round(((o.paidAt ?? now) - o.createdAt) / 60_000))
    return (
      <div>
        <div className="flex justify-end pt-[max(14px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav('/giftcards')} /></div>
        <div className="mt-3"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
        <h2 className="mt-5 text-center font-display text-[24px] font-bold">Card verified and paid</h2>
        <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm text-ink-2">{ngn(o.ngn, 0)} released from escrow to your wallet.</p>
        <div className="mt-5"><OfferProgress step={2} label="Complete" /></div>
        <MDetails rows={[
          ['Card', `${card} · $${o.usd}`],
          ['Rate', `${ngn(o.rate, 0)} / $1`],
          ['You received', ngn(o.ngn), 'text-green'],
          ['Verified in', `${mins} minute${mins === 1 ? '' : 's'}`],
          ['Order ID', o.id, 'font-mono'],
        ]} />
        <div className="mt-3 flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5">
          <span className="grid size-10 place-items-center rounded-[10px] bg-gold/12 text-gold"><Wallet className="size-[18px]" /></span>
          <span className="min-w-0 flex-1"><span className="block text-xs text-ink-3">NGN wallet · simulated</span><span className="block font-display text-[16px] font-bold num">{ngn(wallet)}</span></span>
          <m.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3 }} className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2.5 py-1 text-xs font-semibold text-green"><ArrowUp className="size-3" />+{ngn(o.ngn, 0)}</m.span>
        </div>
        <MBottomAction>
          <button type="button" onClick={() => nav('/giftcards/sell')} className={mBtn.ghost + ' bg-transparent'}><Gift className="size-[18px]" />Sell another</button>
          <button type="button" onClick={() => nav('/wallet')} className={mBtn.gold}><Wallet className="size-[18px]" />Go to wallet</button>
        </MBottomAction>
      </div>
    )
  }

  const pct = Math.min(1, (now - o.createdAt) / VERIFY_MS)
  const minsLeft = Math.max(1, Math.ceil(((1 - pct) * VERIFY_MS) / 60_000 * 20))
  const steps = [
    { t: 'Card submitted', s: `Today, ${fmtTime(o.createdAt)}`, st: 'done' },
    { t: 'Buyer naira reserved', s: `Today, ${fmtTime(o.createdAt)}`, st: 'done' },
    { t: 'Balance check', s: `In progress · ~${minsLeft} min`, st: 'active' },
    { t: 'Escrow released to you', s: 'Pending', st: 'todo' },
  ]

  return (
    <div>
      <MHeader title={`Order #${o.id}`} back="/giftcards" right={<MIconBtn icon={MessageCircle} label="Message verifier" className="border-0 bg-transparent" onClick={() => nav('/messages?t=support')} />} />
      <MStatusGlyph tone="gold"><m.span animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}><ScanSearch className="size-9" /></m.span></MStatusGlyph>
      <h2 className="mt-4 text-center font-display text-[24px] font-bold">Verifying your card</h2>
      <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm text-ink-2">{ngn(o.ngn, 0)} is reserved in escrow while we confirm the balance.</p>
      <div className="mt-4"><OfferProgress step={1} label="Verification" /></div>

      <div className="rounded-[16px] border border-line bg-surface px-4">
        {steps.map((s, i) => (
          <div key={s.t} className={cn('flex items-center gap-3 py-3', i > 0 && 'border-t border-line')}>
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', s.st === 'done' ? 'bg-green/15 text-green' : s.st === 'active' ? 'bg-amber/15 text-amber' : 'border border-line-strong text-ink-3')}>
              {s.st === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : s.st === 'active' ? <Loader className="size-3.5 animate-spin" /> : <span className="size-1.5 rounded-full bg-current" />}
            </span>
            <span><span className={cn('block text-[14px] font-semibold', s.st === 'todo' && 'text-ink-3')}>{s.t}</span><span className="block text-xs text-ink-3">{s.s}</span></span>
          </div>
        ))}
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full bg-gold" animate={{ width: `${pct * 100}%` }} transition={{ ease: 'linear', duration: 1 }} /></div>

      <MDetails className="mt-3" rows={[
        ['Brand', `${card} · ${o.form.toLowerCase()}`],
        ['Value', `$${o.usd.toFixed(2)}`],
        ['Rate', `${ngn(o.rate, 0)} / $1`, 'text-gold'],
      ]} />

      <MBottomAction>
        <button type="button" onClick={() => nav('/messages?t=support')} className={mBtn.ghost + ' bg-transparent'}><MessageCircle className="size-[18px]" />Message verifier</button>
      </MBottomAction>
    </div>
  )
}

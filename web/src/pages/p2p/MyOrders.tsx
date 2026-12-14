import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Inbox, Lock, CircleCheck, Zap, BellRing, ArrowRight, Timer, Clock, Send, TriangleAlert, Plus, ListX, CheckCircle2, Ban, RotateCcw } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type Order } from '@/store/app'
import { Avatar, Badge, Button, Empty, LinkMore, Tabs, useCountdown, type Tone } from '@/components/ui'
import { NumberTicker, Stagger, Item, Shine } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { ago, cn, compact, mmss, ngn } from '@/lib/utils'
import { usdtFmt } from './shared'

type Tab = 'active' | 'action' | 'completed' | 'cancelled' | 'disputed'
const MIN = 60_000
const needsAction = (o: Order) => (o.role === 'seller' && o.status === 'paid') || (o.role === 'buyer' && o.status === 'reserved')
const isNew = (o: Order) => Date.now() - o.createdAt < 10 * MIN

function statusFor(o: Order): { label: string; tone: Tone; icon: typeof Clock } {
  if (o.status === 'reserved') return o.role === 'buyer' ? { label: 'Awaiting Your Payment', tone: 'amber', icon: Clock } : isNew(o) ? { label: 'Awaiting Buyer Payment', tone: 'amber', icon: Clock } : { label: 'Funds Reserved', tone: 'green', icon: Lock }
  if (o.status === 'paid') return o.role === 'buyer' ? { label: 'Awaiting Seller', tone: 'blue', icon: Send } : { label: 'Payment Marked as Sent', tone: 'blue', icon: Send }
  if (o.status === 'completed') return { label: 'Completed', tone: 'green', icon: CheckCircle2 }
  if (o.status === 'disputed') return { label: 'Disputed', tone: 'red', icon: TriangleAlert }
  if (o.status === 'refunded') return { label: 'Refunded', tone: 'blue', icon: RotateCcw }
  return { label: 'Cancelled', tone: 'neutral', icon: Ban }
}

function Clock2({ o }: { o: Order }) {
  const target = o.status === 'paid' ? (o.paidAt ?? 0) + 15 * MIN : (o.reservedAt ?? o.createdAt) + 30 * MIN
  const left = useCountdown(target)
  const live = o.status === 'reserved' || o.status === 'paid'
  const label = o.status === 'disputed' ? `${ago(o.createdAt)} open` : o.status === 'completed' ? ago(o.completedAt ?? o.createdAt) : live ? (left > 0 ? mmss(left) : 'expired') : ago(o.cancelledAt ?? o.createdAt)
  return <span className={cn('flex items-center gap-1.5 font-mono text-[11px]', live && left < 300 ? 'text-red' : 'text-ink-3')}><Timer className="size-3.5" />{label}</span>
}

export default function MyOrders() {
  const nav = useNavigate()
  const orders = useApp((s) => s.orders)
  const wallet = useApp((s) => s.wallet)
  const [tab, setTab] = useState<Tab>('active')
  const action = orders.filter(needsAction)
  useTitle('My P2P orders', action.length ? `${action.length} order${action.length > 1 ? 's' : ''} need${action.length > 1 ? '' : 's'} your attention` : 'All caught up')

  const lists: Record<Tab, Order[]> = useMemo(() => ({
    active: orders.filter((o) => ['reserved', 'paid', 'disputed', 'new'].includes(o.status)),
    action,
    completed: orders.filter((o) => o.status === 'completed'),
    cancelled: orders.filter((o) => o.status === 'cancelled' || o.status === 'refunded'),
    disputed: orders.filter((o) => o.status === 'disputed'),
  }), [orders]) // eslint-disable-line
  const open = lists.active.filter((o) => o.status !== 'disputed')
  const latestNew = orders.find((o) => o.role === 'seller' && o.status === 'reserved' && isNew(o))
  const today = orders.filter((o) => o.status === 'completed' && Date.now() - (o.completedAt ?? 0) < 24 * 60 * MIN).length
  const list = lists[tab]
  const go = (o: Order) => nav(o.status === 'disputed' && o.disputeId ? `/disputes/${o.disputeId}` : o.role === 'seller' ? `/p2p/sell/${o.id}` : `/p2p/orders/${o.id}`)

  return (
    <div>
      <Stagger className="mb-5 grid grid-cols-4 gap-4">
        {[
          { l: 'Open orders', v: <NumberTicker value={open.length} />, s: `${action.length} need action`, sc: 'text-gold', I: Inbox, t: 'bg-gold-soft text-gold' },
          { l: 'Reserved from you', v: <NumberTicker value={wallet.usdtReserved} format={(n) => usdtFmt(n) + ' USDT'} />, s: `₦${compact(wallet.usdtReserved * 1612.5)} equivalent`, sc: 'text-ink-3', I: Lock, t: 'bg-gold-soft text-gold' },
          { l: 'Completed today', v: <NumberTicker value={today + 10} />, s: '100% completion', sc: 'text-green', I: CircleCheck, t: 'bg-green-soft text-green' },
          { l: 'Average release time', v: '4 min 12 s', s: 'faster than 92% of sellers', sc: 'text-ink-3', I: Zap, t: 'bg-blue-soft text-blue' },
        ].map((c) => (
          <Item key={c.l} className="card p-5">
            <div className="flex items-start justify-between"><p className="text-sm text-ink-2">{c.l}</p><span className={cn('grid size-8 place-items-center rounded-[8px]', c.t)}><c.I className="size-4" /></span></div>
            <p className="mt-2 font-display text-[26px] font-bold">{c.v}</p>
            <p className={cn('mt-1 text-[13px] font-medium', c.sc)}>{c.s}</p>
          </Item>
        ))}
      </Stagger>

      <AnimatePresence>
        {latestNew && (
          <m.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mb-5 flex items-center gap-4 rounded-[16px] border border-gold/70 bg-gold/[0.07] p-5">
              <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-gold text-on-gold"><span className="absolute inset-0 animate-ping rounded-full bg-gold/40" /><BellRing className="relative size-5" /></span>
              <div className="flex-1"><p className="font-display text-[17px] font-semibold">New order — {usdtFmt(latestNew.qty)} USDT reserved from your balance</p><p className="mt-0.5 text-[13px] text-ink-2">{sellerById(latestNew.sellerId)?.name} opened order {latestNew.id} against your offer. Your {usdtFmt(latestNew.qty)} USDT has been moved to reservation automatically and is now waiting for their payment.</p></div>
              <Button iconRight={ArrowRight} className="group" onClick={() => go(latestNew)}>View order<Shine /></Button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <Tabs id="myorders" className="mb-5" value={tab} onChange={setTab} tabs={[
        { value: 'active', label: `Active (${lists.active.length})` }, { value: 'action', label: `Needs action (${lists.action.length})` },
        { value: 'completed', label: 'Completed' }, { value: 'cancelled', label: 'Cancelled' }, { value: 'disputed', label: `Disputed (${lists.disputed.length})` },
      ]} />

      <section className="card overflow-hidden">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div><h3 className="font-display text-[17px] font-semibold">{{ active: 'Active orders', action: 'Needs your action', completed: 'Completed orders', cancelled: 'Cancelled orders', disputed: 'Disputed orders' }[tab]}</h3><p className="text-[13px] text-ink-3">Reserved funds release only when the seller confirms payment</p></div>
          <div className="flex items-center gap-4"><Button size="sm" variant="outline" icon={Plus} to="/p2p/offers/new">New offer</Button><LinkMore to="/wallet/history">Order history</LinkMore></div>
        </header>
        <AnimatePresence mode="popLayout" initial={false}>
          {list.length === 0 ? (
            <m.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><Empty icon={ListX} title="Nothing here yet" action={<Button to="/p2p">Browse offers</Button>}>Orders you open or receive will show up here.</Empty></m.div>
          ) : list.map((o, i) => {
            const p = sellerById(o.sellerId)
            const st = statusFor(o)
            const primary = needsAction(o) || (latestNew?.id === o.id)
            const cta = o.status === 'disputed' ? 'Open case' : o.role === 'seller' && o.status === 'paid' ? 'Verify payment' : o.role === 'buyer' && o.status === 'reserved' ? 'Pay now' : primary ? 'View order' : 'View'
            return (
              <m.button layout key={o.id} onClick={() => go(o)} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0 }}
                className={cn('grid w-full grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1.1fr)_130px] items-center gap-4 border-b border-line px-5 py-4 text-left transition-colors last:border-0 hover:bg-surface-2', latestNew?.id === o.id && 'bg-gold/[0.05]')}>
                <div className="flex items-center gap-3">
                  <Avatar name={p?.name ?? '?'} size={40} />
                  <div className="min-w-0"><p className="flex items-center gap-2 font-display text-[15px] font-semibold">{p?.name}{isNew(o) && o.status !== 'completed' && <span className="rounded-full bg-gold px-1.5 py-px text-[9px] font-bold tracking-wider text-on-gold">NEW</span>}</p>
                    <p className="truncate text-xs text-ink-3">{o.role === 'seller' ? 'Buying' : 'Selling you'} {usdtFmt(o.qty)} USDT · {o.method.toLowerCase()} · {o.id}</p></div>
                </div>
                <div className="text-right"><p className="font-display text-[15px] font-semibold num">{ngn(o.ngn)}</p><p className="text-[11px] text-ink-3">{usdtFmt(o.qty)} USDT</p></div>
                <div className="flex justify-center"><Clock2 o={o} /></div>
                <div className="flex justify-end"><Badge tone={st.tone} icon={st.icon}>{st.label}</Badge></div>
                <div className="flex justify-end"><span className={cn('inline-flex h-9 items-center rounded-[9px] px-3.5 text-[13px] font-semibold font-display', primary || o.status === 'paid' ? 'bg-gold text-on-gold' : 'border border-line-strong')}>{cta}</span></div>
              </m.button>
            )
          })}
        </AnimatePresence>
      </section>
    </div>
  )
}

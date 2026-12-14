import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowDownLeft, ArrowUpRight, Ban, BellRing, CheckCircle2, ChevronRight, Clock, Inbox, Lock, Plus, RotateCcw, Send, Timer, TriangleAlert } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type Order } from '@/store/app'
import { Avatar, useCountdown } from '@/components/ui'
import { MHeader, MIconBtn, MSwitch } from '@/components/mobile'
import { sellerById } from '@/data/p2p'
import { ago, cn, mmss, ngn } from '@/lib/utils'
import { usdtFmt } from '@/pages/p2p/shared'

const MIN = 60_000
type Filter = 'active' | 'completed' | 'closed'
const needsAction = (o: Order) => (o.role === 'seller' && o.status === 'paid') || (o.role === 'buyer' && o.status === 'reserved')

function status(o: Order): { label: string; cls: string; icon: typeof Clock } {
  if (o.status === 'reserved') return o.role === 'buyer' ? { label: 'Pay now', cls: 'bg-amber/15 text-amber', icon: Clock } : { label: 'Awaiting buyer', cls: 'bg-amber/15 text-amber', icon: Lock }
  if (o.status === 'paid') return o.role === 'buyer' ? { label: 'Awaiting release', cls: 'bg-blue/15 text-blue', icon: Send } : { label: 'Confirm payment', cls: 'bg-blue/15 text-blue', icon: BellRing }
  if (o.status === 'completed') return { label: 'Completed', cls: 'bg-green/15 text-green', icon: CheckCircle2 }
  if (o.status === 'disputed') return { label: 'Disputed', cls: 'bg-red/15 text-red', icon: TriangleAlert }
  if (o.status === 'refunded') return { label: 'Refunded', cls: 'bg-blue/15 text-blue', icon: RotateCcw }
  return { label: 'Cancelled', cls: 'bg-surface-3 text-ink-3', icon: Ban }
}

function Left({ o }: { o: Order }) {
  const live = o.status === 'reserved' || o.status === 'paid'
  const left = useCountdown(o.status === 'paid' ? (o.paidAt ?? 0) + 15 * MIN : (o.reservedAt ?? o.createdAt) + 30 * MIN)
  const label = live ? (left > 0 ? mmss(left) : 'expired') : ago(o.completedAt ?? o.cancelledAt ?? o.createdAt)
  return <span className={cn('inline-flex items-center gap-1 font-mono text-[11px]', live && left < 300 ? 'text-red' : 'text-ink-3')}><Timer className="size-3" />{label}</span>
}

export default function MMyOrders() {
  const nav = useNavigate()
  const orders = useApp((s) => s.orders)
  const myOffers = useApp((s) => s.myOffers)
  const [view, setView] = useState<'orders' | 'offers'>('orders')
  const [filter, setFilter] = useState<Filter>('active')
  useTitle('My orders')
  const lists = useMemo(() => ({
    active: orders.filter((o) => ['reserved', 'paid', 'disputed', 'new'].includes(o.status)),
    completed: orders.filter((o) => o.status === 'completed'),
    closed: orders.filter((o) => o.status === 'cancelled' || o.status === 'refunded'),
  }), [orders])
  const action = orders.filter(needsAction).length
  const list = lists[filter]
  const go = (o: Order) => nav(o.status === 'disputed' && o.disputeId ? `/disputes/${o.disputeId}` : o.role === 'seller' ? `/p2p/sell/${o.id}` : `/p2p/orders/${o.id}`)

  return (
    <div>
      <MHeader back="/p2p" title="My orders" sub={action ? `${action} need${action > 1 ? '' : 's'} your attention` : 'All caught up'} right={<MIconBtn icon={Plus} label="Create offer" onClick={() => nav('/p2p/offers/new')} />} />
      <MSwitch options={[{ value: 'orders', label: `Orders · ${orders.length}` }, { value: 'offers', label: `My offers · ${myOffers.length}` }] as const} value={view} onChange={setView} />

      {view === 'orders' ? (
        <>
          <div className="mt-4 flex gap-2">
            {([['active', 'Active'], ['completed', 'Completed'], ['closed', 'Cancelled']] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setFilter(k)} className={cn('h-9 rounded-full border px-4 text-[13px] font-medium transition-colors', filter === k ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>
                {l} <span className="ml-0.5 text-ink-3">{lists[k].length}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="popLayout">
            <m.div key={filter} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 space-y-2.5">
              {list.length === 0 && (
                <div className="flex flex-col items-center py-14 text-center"><Inbox className="size-9 text-ink-3" /><p className="mt-3 font-display text-[16px] font-semibold">No {filter === 'closed' ? 'cancelled' : filter} orders</p><p className="mt-1 text-sm text-ink-3">Orders you open or receive show up here.</p></div>
              )}
              {list.map((o) => {
                const s = sellerById(o.sellerId)
                const st = status(o)
                const buy = o.role === 'buyer'
                return (
                  <button key={o.id} type="button" onClick={() => go(o)} className={cn('w-full rounded-[16px] border bg-surface p-3.5 text-left active:bg-surface-2', needsAction(o) ? 'border-gold/50' : 'border-line')}>
                    <div className="flex items-center gap-3">
                      <span className="relative"><Avatar name={s?.name ?? '?'} size={38} /><span className={cn('absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full border-2 border-surface', buy ? 'bg-green text-on-gold' : 'bg-red text-white')}>{buy ? <ArrowDownLeft className="size-2.5" strokeWidth={3} /> : <ArrowUpRight className="size-2.5" strokeWidth={3} />}</span></span>
                      <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-semibold">{buy ? 'Buy' : 'Sell'} {usdtFmt(o.qty)} USDT</p><p className="truncate text-xs text-ink-3">{buy ? 'from' : 'to'} {s?.name} · {o.id}</p></div>
                      <ChevronRight className="size-4 text-ink-3" />
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                      <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold', st.cls)}><st.icon className="size-3" />{st.label}</span>
                      <Left o={o} />
                      <span className="ml-auto font-display text-[15px] font-bold num">{ngn(o.ngn)}</span>
                    </div>
                  </button>
                )
              })}
            </m.div>
          </AnimatePresence>
        </>
      ) : (
        <div className="mt-4 space-y-2.5">
          {myOffers.length === 0 && (
            <div className="flex flex-col items-center py-14 text-center">
              <Inbox className="size-9 text-ink-3" /><p className="mt-3 font-display text-[16px] font-semibold">No offers yet</p><p className="mt-1 text-sm text-ink-3">Publish an offer and buyers come to you.</p>
              <button type="button" onClick={() => nav('/p2p/offers/new')} className="mt-5 inline-flex h-11 items-center gap-2 rounded-[12px] bg-gold px-5 font-semibold text-on-gold"><Plus className="size-4" />Create an offer</button>
            </div>
          )}
          {myOffers.map((f) => (
            <div key={f.id} className="rounded-[16px] border border-line bg-surface p-4">
              <div className="flex items-center justify-between"><p className="text-[15px] font-semibold">{f.side === 'sell' ? 'Sell' : 'Buy'} {f.asset}</p><span className="inline-flex items-center gap-1.5 rounded-full bg-green/15 px-2.5 py-1 text-[11px] font-semibold text-green"><span className="size-1.5 animate-pulse rounded-full bg-green" />Live</span></div>
              <p className="mt-2 font-display text-[22px] font-bold text-gold num">{ngn(f.rate)}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-xs">
                <div><p className="text-ink-3">Limits</p><p className="mt-0.5 font-semibold">{ngn(f.min, 0)} – {ngn(f.max, 0)}</p></div>
                <div className="text-right"><p className="text-ink-3">Available</p><p className="mt-0.5 font-semibold">{usdtFmt(f.available)} {f.asset}</p></div>
              </div>
              <p className="mt-2.5 text-xs text-ink-3">{f.methods.join(' · ')} · {f.window} min window</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

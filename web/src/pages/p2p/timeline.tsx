import { Send } from 'lucide-react'
import type { Order } from '@/store/app'
import type { TLItem } from '@/components/ui'
import { sellerById } from '@/data/p2p'
import { fmtTimeSec, ngn } from '@/lib/utils'

const t = (n?: number) => (n ? fmtTimeSec(n) : undefined)

/** Shared timeline — both parties see the same thing */
export function orderTimeline(o: Order, opts: { detailed?: boolean } = {}): TLItem[] {
  const s = sellerById(o.sellerId)!
  const qty = `${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`
  const buyer = o.role === 'buyer'
  const items: TLItem[] = [
    { title: 'Order created', body: `Order opened against offer ${o.offerId}${buyer ? ` from ${s.name}` : ''}.`, state: 'done', time: t(o.createdAt) },
  ]
  if (opts.detailed) items.push({ title: 'Escrow reservation requested', body: 'BlackStreet asked the custody partner to lock the seller’s funds.', state: o.reservedAt ? 'done' : 'active', time: t(o.reservedAt ? o.reservedAt - 8000 : undefined) })
  items.push({ title: 'Funds reserved', body: `${qty} locked. ${buyer ? 'The seller cannot withdraw or sell it.' : 'Neither party can move it while the order is open.'}`, state: o.reservedAt ? 'done' : 'todo', time: t(o.reservedAt) })

  if (o.status === 'cancelled') {
    items.push({ title: 'Order cancelled', body: 'The reservation was released. No money moved.', state: 'fail', time: t(o.cancelledAt) })
    return items
  }
  items.push(o.paidAt
    ? { title: 'Payment marked as sent', body: buyer ? `You stated ${ngn(o.ngn)} was transferred. This is your claim — it is not a verification that the seller received it.` : `${s.name} says ${ngn(o.ngn)} was sent to your account.`, state: 'sent', icon: Send, time: t(o.paidAt) }
    : { title: buyer ? 'Awaiting your payment' : 'Awaiting buyer payment', body: buyer ? `Send ${ngn(o.ngn)} to the seller’s account and mark the order as paid.` : `${s.name} has 30 minutes to send ${ngn(o.ngn)}.`, state: o.reservedAt ? 'active' : 'todo' })

  if (o.status === 'disputed') {
    items.push({ title: 'Dispute opened', body: 'The reserved funds are frozen until a moderator decides.', state: 'fail' })
    return items
  }
  if (o.status === 'completed') {
    items.push({ title: buyer ? 'Seller confirmed receipt' : 'You confirmed receipt', body: `${buyer ? s.name + ' verified' : 'You verified'} ${ngn(o.ngn)} landed in the account.`, state: 'done', time: t(o.confirmedAt) })
    items.push({ title: 'Funds released', body: buyer ? `${qty} moved from reservation to your available balance.` : `${qty} released to ${s.name}; ${ngn(o.ngn)} is in your available balance.`, state: 'done', time: t(o.completedAt) })
  } else {
    items.push({ title: buyer ? 'Awaiting seller confirmation' : 'Your confirmation', body: buyer ? `${s.name} must check their account and confirm receipt before the reserved USDT is released to you.` : 'Check your bank app, then confirm receipt to release the USDT.', state: o.paidAt ? 'active' : 'todo' })
    items.push({ title: 'Completed', body: buyer ? 'Reserved funds release to your available balance.' : 'The order closes and both sides can rate each other.', state: 'todo' })
  }
  return items
}

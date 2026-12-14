import { Scale, BanknoteX, Clock4, CircleAlert, UserX, ShieldAlert, type LucideIcon } from 'lucide-react'
import type { Order } from '@/store/app'
import { sellerById } from '@/data/p2p'
import { cn, fmtDate, fmtTime, ngn } from '@/lib/utils'
import { Row } from '@/components/ui'

export const DSP_STEPS = ['Reason', 'Evidence', 'Review', 'Outcome']

export type Reason = { code: string; title: string; sub: string; icon: LucideIcon }
export const buyerReasons: Reason[] = [
  { code: 'DSP-01', title: 'I paid but the seller has not released', sub: 'You transferred the money and the seller is not confirming receipt.', icon: BanknoteX },
  { code: 'DSP-02', title: 'The seller is unresponsive', sub: 'No reply within the response window and no release.', icon: Clock4 },
  { code: 'DSP-03', title: 'The amount or rate is wrong', sub: 'What you received does not match the agreed order.', icon: CircleAlert },
  { code: 'DSP-04', title: 'Account or name mismatch', sub: "The receiving account did not match the seller's verified details.", icon: UserX },
  { code: 'DSP-05', title: 'I suspect fraud', sub: 'You were asked to pay outside BlackStreet or pressured to confirm early.', icon: ShieldAlert },
]
export const sellerReasons: Reason[] = [
  { code: 'DSP-11', title: 'Payment not received', sub: 'The buyer marked the order as paid but no money arrived.', icon: BanknoteX },
  { code: 'DSP-12', title: 'Partial payment', sub: 'The amount that arrived is less than the order total.', icon: CircleAlert },
  { code: 'DSP-13', title: 'Third-party payment', sub: "The sender's name does not match the verified buyer.", icon: UserX },
  { code: 'DSP-14', title: 'I suspect fraud', sub: 'Edited receipts, chargeback threats or pressure to release.', icon: ShieldAlert },
]
export const reasonByTitle = (t: string) => [...buyerReasons, ...sellerReasons].find((r) => r.title === t) ?? { code: 'DSP-00', title: t, sub: '', icon: Scale }

export function OrderStrip({ o, right, rightTone = 'gold', sub }: { o: Order; right: string; rightTone?: 'gold' | 'green' | 'neutral'; sub: string }) {
  const p = sellerById(o.sellerId)
  return (
    <div className="card mb-5 flex items-center gap-4 p-5">
      <span className="grid size-11 place-items-center rounded-[10px] bg-red-soft text-red"><Scale className="size-5" /></span>
      <div className="flex-1">
        <p className="font-display text-[16px] font-semibold">{o.role === 'buyer' ? 'Buy' : 'Sell'} {o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT {o.role === 'buyer' ? 'from' : 'to'} {p?.name}</p>
        <p className="text-xs text-ink-3">{o.id} · {ngn(o.ngn)} · {sub}</p>
      </div>
      <div className="text-right"><p className={cn('font-display text-lg font-bold', rightTone === 'green' ? 'text-green' : rightTone === 'gold' ? 'text-gold' : 'text-ink')}>{o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT</p><p className="text-[11px] text-ink-3">{right}</p></div>
    </div>
  )
}

export function ReasonCard({ r, sub }: { r: Reason; sub?: string }) {
  return (
    <div className="flex items-center gap-4 rounded-[12px] border border-red/70 bg-red/[0.08] p-4">
      <span className="grid size-9 place-items-center rounded-[8px] bg-red text-white"><r.icon className="size-4" /></span>
      <div><p className="font-display text-[15px] font-semibold">{r.title}</p><p className="text-xs text-ink-3">{sub ?? `Reason code ${r.code} · evidence requirement: proof of payment`}</p></div>
    </div>
  )
}

export function CaseFacts({ o, files }: { o: Order; files?: number }) {
  const p = sellerById(o.sellerId)
  const paid = o.paidAt ?? o.createdAt
  return (
    <div className="mt-3 text-[13px]">
      <Row className="py-1.5" label="Order reference" value={<span className="font-mono">{o.id}</span>} />
      <Row className="py-1.5" label="Counterparty" value={`${p?.name} · ${p?.orders.toLocaleString()} trades`} />
      <Row className="py-1.5" label="Amount in escrow" value={`${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`} />
      <Row className="py-1.5" label={o.role === 'buyer' ? 'You transferred' : 'Buyer claims to have sent'} value={ngn(o.ngn)} />
      <Row className="py-1.5" label={o.role === 'buyer' ? 'From account' : 'To account'} value="GTBank · ****4471" />
      <Row className="py-1.5" label="Narration used" value={<span className="font-mono">{o.id}</span>} />
      <Row className="py-1.5" label="Payment marked sent" value={`${fmtDate(paid)} at ${fmtTime(paid)}`} />
      {files !== undefined && <Row className="py-1.5" label="Evidence attached" value={`${files} file${files === 1 ? '' : 's'}`} />}
    </div>
  )
}

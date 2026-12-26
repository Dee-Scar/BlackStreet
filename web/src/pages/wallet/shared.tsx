import { ShieldCheck, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, RotateCcw, XCircle, Handshake, Bitcoin, Users, Receipt, Gift, type LucideIcon } from 'lucide-react'
import { useApp, type Txn } from '@/store/app'
import { NumberTicker } from '@/components/fx'
import { ngn } from '@/lib/utils'
import type { Tone } from '@/components/ui'

export function Money({ value, className, signed, dp = 2, animate }: { value: number; className?: string; signed?: boolean; dp?: 0 | 2; animate?: boolean }) {
  const hide = useApp((s) => s.hideBalances)
  if (hide) return <span className={className}>₦ ••••••</span>
  const prefix = signed && value > 0 ? '+' : ''
  if (animate) return <NumberTicker className={className} value={value} format={(n) => prefix + ngn(n, dp)} />
  return <span className={`num ${className ?? ''}`}>{prefix}{ngn(value, dp)}</span>
}

export const txVisual = (t: Txn): { icon: LucideIcon; tone: Tone } => {
  switch (t.kind) {
    case 'escrow': return { icon: ShieldCheck, tone: 'gold' }
    case 'p2p': return { icon: ShieldCheck, tone: t.status === 'disputed' ? 'red' : 'gold' }
    case 'deposit': return { icon: ArrowDownLeft, tone: 'green' }
    case 'withdrawal': return { icon: ArrowUpRight, tone: 'amber' }
    case 'transfer': return { icon: ArrowLeftRight, tone: 'blue' }
    case 'release': return { icon: ArrowUpRight, tone: 'green' }
    case 'refund': return { icon: RotateCcw, tone: 'blue' }
    case 'cancel': return { icon: XCircle, tone: 'neutral' }
    case 'agent': return { icon: Handshake, tone: 'gold' }
    case 'crypto': return { icon: Bitcoin, tone: 'gold' }
    case 'sub': return { icon: Users, tone: 'blue' }
    case 'bill': return { icon: Receipt, tone: 'gold' }
    case 'giftcard': return { icon: Gift, tone: t.amount > 0 ? 'green' : 'gold' }
    case 'fx': return { icon: ArrowLeftRight, tone: t.amount > 0 ? 'green' : 'gold' }
  }
}

export const amountTone = (n: number) => (n > 0 ? 'text-green' : n < 0 ? 'text-ink' : 'text-ink-3')

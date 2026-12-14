import { CheckCircle2, Info, TriangleAlert, MessageSquare, Users, ShieldCheck, Handshake, KeyRound } from 'lucide-react'
import type { Notification } from '@/store/app'

export function noteIcon(kind: Notification['kind']) {
  switch (kind) {
    case 'success': return { icon: CheckCircle2, cls: 'bg-green-soft text-green' }
    case 'warn': return { icon: TriangleAlert, cls: 'bg-amber-soft text-amber' }
    case 'message': return { icon: MessageSquare, cls: 'bg-surface-3 text-ink-2' }
    case 'community': return { icon: Users, cls: 'bg-blue-soft text-blue' }
    case 'escrow': return { icon: ShieldCheck, cls: 'bg-green-soft text-green' }
    case 'agent': return { icon: Handshake, cls: 'bg-gold-soft text-gold' }
    case 'security': return { icon: KeyRound, cls: 'bg-red-soft text-red' }
    default: return { icon: Info, cls: 'bg-blue-soft text-blue' }
  }
}

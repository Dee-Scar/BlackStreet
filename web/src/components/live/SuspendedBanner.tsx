import { Link } from 'react-router-dom'
import { CircleSlash } from 'lucide-react'
import { useLive } from '@/store/liveState'
import { cn } from '@/lib/utils'

/** Shown to a member an admin has suspended. Reading and the support chat still work. */
export function SuspendedBanner({ className }: { className?: string }) {
  const { suspended, suspendReason } = useLive()
  if (!suspended) return null
  return (
    <div className={cn('flex items-start gap-3 rounded-[14px] border border-red/40 bg-red/[0.07] p-4 text-sm', className)}>
      <CircleSlash className="mt-0.5 size-5 shrink-0 text-red" />
      <div className="min-w-0">
        <p className="font-semibold text-red">Your account is suspended</p>
        <p className="mt-0.5 text-ink-2">{suspendReason ? `Reason: ${suspendReason}. ` : ''}You can still read, but posting and messaging other members are paused. <Link to="/messages?t=support" className="font-semibold text-gold">Message support</Link> to appeal.</p>
      </div>
    </div>
  )
}

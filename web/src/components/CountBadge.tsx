import { AnimatePresence, m } from 'motion/react'
import { cn } from '@/lib/utils'

/** Unread count pinned to the top-right of an icon button. Hidden at 0; shows 99+ past 99. Parent must be `relative`. */
export function CountBadge({ n, className }: { n: number; className?: string }) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <m.span key="b" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 28 }}
          aria-label={`${n} unread`}
          className={cn('pointer-events-none absolute -top-1.5 -right-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red px-1 text-[10px] leading-none font-bold text-white ring-2 ring-bg num', className)}>
          {n > 99 ? '99+' : n}
        </m.span>
      )}
    </AnimatePresence>
  )
}

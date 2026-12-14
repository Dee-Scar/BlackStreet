import { useRef, useState, type ReactNode } from 'react'
import { animate, m, useMotionValue, useTransform } from 'motion/react'
import { Check, ChevronsRight, Loader, Circle } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Order · Escrow · Payment · Release tracker (M29.5–M29.8). `current` = index of the active step; 4 = all done. */
export function MOrderSteps({ current, className }: { current: number; className?: string }) {
  const steps = ['Order', 'Escrow', 'Payment', 'Release']
  return (
    <ol className={cn('my-5 grid grid-cols-4', className)}>
      {steps.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={s} className="flex flex-col items-center gap-1.5">
            <span className={cn('grid size-6 place-items-center rounded-full border',
              done ? 'border-green/40 bg-green/15 text-green' : active ? 'border-gold/70 bg-gold/15 text-gold' : 'border-line-strong bg-surface-3 text-ink-3')}>
              {done ? <Check className="size-3.5" strokeWidth={2.5} /> : active ? <Loader className="size-3.5 animate-[spin_3s_linear_infinite]" /> : <Circle className="size-3" />}
            </span>
            <span className={cn('text-[11px]', active ? 'font-semibold text-gold' : done ? 'text-ink-2' : 'text-ink-3')}>{s}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Bordered card of label / value rows separated by hairlines. */
export function MDetails({ rows, className }: { rows: [ReactNode, ReactNode, string?][]; className?: string }) {
  return (
    <div className={cn('rounded-[16px] border border-line bg-surface px-4', className)}>
      {rows.map(([l, v, cls], i) => (
        <div key={i} className={cn('flex items-center justify-between gap-3 py-3.5 text-[13px]', i > 0 && 'border-t border-line')}>
          <span className="text-ink-3">{l}</span>
          <span className={cn('min-w-0 truncate text-right font-medium text-ink', cls)}>{v}</span>
        </div>
      ))}
    </div>
  )
}

/** Big round status glyph at the top of an order screen. */
export function MStatusGlyph({ tone, children }: { tone: 'gold' | 'blue' | 'green' | 'red'; children: ReactNode }) {
  const t = {
    gold: 'border-gold/60 bg-gold/10 text-gold shadow-[0_0_60px_-10px_#d5ad6266]',
    blue: 'border-blue/70 bg-blue/10 text-blue shadow-[0_0_60px_-10px_#4a8cff66]',
    green: 'border-green/70 bg-green/10 text-green shadow-[0_0_70px_-8px_#24c78a77]',
    red: 'border-red/60 bg-red/10 text-red shadow-[0_0_60px_-10px_#e5484d55]',
  }[tone]
  return (
    <m.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className={cn('mx-auto grid size-[88px] place-items-center rounded-full border-2', t)}>
      {children}
    </m.div>
  )
}

/** "Slide to open escrow order" — drag the knob to the end to confirm. */
export function SlideToConfirm({ label, onConfirm, disabled, tone = 'gold', busyLabel = 'Opening escrow…' }: { label: string; onConfirm: () => void; disabled?: boolean; tone?: 'gold' | 'green'; busyLabel?: string }) {
  const track = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const [done, setDone] = useState(false)
  const max = () => (track.current ? track.current.clientWidth - 56 - 8 : 260)
  const fade = useTransform(x, (v) => 1 - Math.min(1, v / (max() * 0.7)))
  const fill = useTransform(x, (v) => v + 56)
  return (
    <div ref={track} className={cn('relative h-14 w-full overflow-hidden rounded-full border border-line-strong bg-surface', disabled && 'opacity-50')}>
      <m.div aria-hidden className={cn('absolute inset-y-0 left-0 rounded-full', tone === 'green' ? 'bg-green/15' : 'bg-gold/15')} style={{ width: fill }} />
      <m.span style={{ opacity: fade }} className="absolute inset-0 grid place-items-center pl-10 text-[15px] font-medium text-ink-2">{done ? busyLabel : label}</m.span>
      <m.button type="button" aria-label={label} disabled={disabled || done}
        drag={disabled || done ? false : 'x'} dragConstraints={track} dragElastic={0} dragMomentum={false} style={{ x }}
        onClick={() => { if (!disabled && !done) { setDone(true); animate(x, max(), { duration: 0.35 }).then(onConfirm) } }}
        onDragEnd={() => {
          if (x.get() > max() * 0.82) { setDone(true); animate(x, max(), { duration: 0.15 }).then(onConfirm) }
          else animate(x, 0, { type: 'spring', stiffness: 500, damping: 35 })
        }}
        className={cn('absolute top-1 left-1 grid size-12 cursor-grab touch-none place-items-center rounded-full text-on-gold active:cursor-grabbing', tone === 'green' ? 'bg-green' : 'bg-gold')}>
        <ChevronsRight className="size-5" />
      </m.button>
    </div>
  )
}

/** Primary/secondary pinned buttons */
export const mBtn = {
  gold: 'flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-gold font-display text-[16px] font-semibold text-on-gold active:scale-[0.98] transition-transform disabled:opacity-40',
  ghost: 'flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-surface font-display text-[16px] font-semibold text-ink active:scale-[0.98] transition-transform',
}

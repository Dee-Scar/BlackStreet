import type { ReactNode } from 'react'
import { m } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { Badge, IconBox, useCountdown, type Tone } from '@/components/ui'
import { cn, mmss } from '@/lib/utils'

export const BUY_STEPS = ['Amount', 'Review', 'Escrow', 'Payment', 'Complete']

const ring: Record<string, string> = {
  green: 'border-green/60 bg-[linear-gradient(120deg,#24c78a14,transparent_55%)]',
  gold: 'border-gold/70 bg-[linear-gradient(120deg,#d5ad6212,transparent_55%)]',
  blue: 'border-blue/70 bg-[linear-gradient(120deg,#4a8cff14,transparent_55%)]',
  red: 'border-red/60 bg-[linear-gradient(120deg,#e5484d14,transparent_55%)]',
  amber: 'border-amber/60 bg-[linear-gradient(120deg,#f5a52414,transparent_55%)]',
}
const numCls: Record<string, string> = { green: 'text-green', gold: 'text-gold', blue: 'text-blue', red: 'text-red', amber: 'text-amber' }

/** Big status hero card used by every order state */
export function OrderHero({ tone, icon: Icon, title, badge, children, meta, right, round }: {
  tone: 'green' | 'gold' | 'blue' | 'red' | 'amber'; icon: LucideIcon; title: ReactNode; badge?: { label: string; tone: Tone; icon?: LucideIcon }
  children?: ReactNode; meta?: ReactNode; right?: ReactNode; round?: boolean
}) {
  return (
    <m.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={cn('mb-5 flex items-center gap-5 rounded-[16px] border p-6', ring[tone])}>
      {round ? (
        <m.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }} className={cn('grid size-16 shrink-0 place-items-center rounded-full', tone === 'green' ? 'bg-green-soft text-green' : 'bg-gold-soft text-gold')}>
          <Icon className="size-8" />
        </m.span>
      ) : <IconBox icon={Icon} tone={tone === 'gold' ? 'gold' : tone} size={60} className="rounded-[12px]" />}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3"><h2 className="font-display text-[24px] font-bold tracking-tight">{title}</h2>{badge && <Badge tone={badge.tone} icon={badge.icon}>{badge.label}</Badge>}</div>
        {children && <p className="mt-1.5 max-w-[820px] text-[13px] leading-relaxed text-ink-2">{children}</p>}
        {meta && <p className="mt-2 font-mono text-[11px] text-ink-3">{meta}</p>}
      </div>
      {right && <div className="shrink-0 text-right">{right}</div>}
    </m.section>
  )
}

export function HeroCountdown({ label, target, caption, tone = 'gold' }: { label: string; target: number; caption?: ReactNode; tone?: 'gold' | 'blue' | 'green' | 'red' | 'amber' }) {
  const left = useCountdown(target)
  return (
    <>
      <p className="text-[10px] font-semibold tracking-[0.16em] text-ink-3 uppercase">{label}</p>
      <p className={cn('mt-1 font-mono text-[38px] font-semibold tabular-nums', left < 300 ? 'text-red' : numCls[tone])}>{mmss(left).replace(':', ' : ')}</p>
      {caption && <p className="text-[11px] text-ink-3">{caption}</p>}
    </>
  )
}

/** Large outlined amount box ("1,000.00 USDT  held by custody partner") */
export function AmountBox({ value, caption, tone = 'gold' }: { value: ReactNode; caption: ReactNode; tone?: 'gold' | 'green' | 'neutral' }) {
  return (
    <div className={cn('mb-4 rounded-[12px] border px-5 py-5 text-center', tone === 'green' ? 'border-green/60 bg-green/[0.06]' : tone === 'gold' ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}>
      <p className={cn('font-display text-[28px] font-bold num', tone === 'green' ? 'text-green' : tone === 'gold' ? 'text-gold' : 'text-ink')}>{value}</p>
      <p className={cn('mt-0.5 text-xs', tone === 'green' ? 'text-green/90' : tone === 'gold' ? 'text-gold/90' : 'text-ink-3')}>{caption}</p>
    </div>
  )
}

/** Numbered explainer list (1/2/3 circles) */
export function Steps({ items }: { items: { title: string; body: ReactNode; tone?: Tone }[] }) {
  const tones: Record<string, string> = { gold: 'bg-gold-soft text-gold', blue: 'bg-blue-soft text-blue', green: 'bg-green-soft text-green', amber: 'bg-amber-soft text-amber', red: 'bg-red-soft text-red' }
  return (
    <ol className="space-y-5">
      {items.map((s, i) => (
        <li key={s.title} className="flex gap-4">
          <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold', tones[s.tone ?? 'gold'])}>{i + 1}</span>
          <div><p className="font-display text-[15px] font-semibold">{s.title}</p><p className="mt-0.5 text-[13px] text-ink-2">{s.body}</p></div>
        </li>
      ))}
    </ol>
  )
}

export const usdtFmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

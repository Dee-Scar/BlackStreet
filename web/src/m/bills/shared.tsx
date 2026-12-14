import type { InputHTMLAttributes, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ChevronRight, CircleCheck, Info, TriangleAlert, Wallet, type LucideIcon } from 'lucide-react'
import { useApp } from '@/store/app'
import { cn, ngn } from '@/lib/utils'

/* Shared pieces for the bills & gift card screens (BS.pen M41 / M42). */

/** "Paying from NGN wallet · ₦… available" strip. */
export function WalletStrip({ label = 'Paying from NGN wallet', onClick, chevron = 'right' }: { label?: string; onClick?: () => void; chevron?: 'right' | 'down' }) {
  const available = useApp((s) => s.wallet.available)
  const hide = useApp((s) => s.hideBalances)
  const nav = useNavigate()
  return (
    <button type="button" onClick={onClick ?? (() => nav('/wallet'))} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3 text-left active:bg-surface-2">
      <span className="grid size-10 place-items-center rounded-[10px] bg-gold/12 text-gold"><Wallet className="size-[18px]" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-ink-3">{label}</span>
        <span className="block font-display text-[15px] font-semibold">{hide ? '₦ ••••••' : ngn(available)} available</span>
      </span>
      <ChevronRight className={cn('size-4 text-ink-3', chevron === 'down' && 'rotate-90')} />
    </button>
  )
}

/** Labelled 48px field with a leading icon and optional trailing adornment. */
export function BField({ label, icon: Icon, right, active, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; icon: LucideIcon; right?: ReactNode; active?: boolean }) {
  return (
    <label className={cn('block', className)}>
      {label && <span className="mb-2 block text-[13px] text-ink-2">{label}</span>}
      <span className={cn('flex h-12 items-center gap-3 rounded-[14px] border bg-surface px-3.5 transition-colors focus-within:border-gold', active ? 'border-gold/80' : 'border-line-strong')}>
        <Icon className="size-[18px] shrink-0 text-ink-3" />
        <input {...rest} className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-ink-3/70" />
        {right}
      </span>
    </label>
  )
}

/** Big "₦ 18,000" amount box with a hint on the right (cashback, kWh…). */
export function BigAmount({ value, onChange, hint, symbol = '₦' }: { value: number; onChange: (n: number) => void; hint?: ReactNode; symbol?: string }) {
  return (
    <span className="flex h-[58px] items-center gap-2.5 rounded-[14px] border border-gold/70 bg-surface px-4 focus-within:shadow-[0_0_0_4px_#d5ad6214]">
      <span className="font-display text-[22px] font-semibold text-ink-3">{symbol}</span>
      <input inputMode="numeric" aria-label="Amount" value={value ? value.toLocaleString('en-NG') : ''} placeholder="0"
        onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, '')) || 0)}
        className="min-w-0 flex-1 bg-transparent font-display text-[24px] font-bold text-ink outline-none placeholder:text-ink-3/50" />
      {hint}
    </span>
  )
}

/** Row of quick-pick amounts. */
export function Presets({ values, value, onPick, format = (n: number) => ngn(n, 0) }: { values: number[]; value: number; onPick: (n: number) => void; format?: (n: number) => string }) {
  return (
    <div className="mt-2.5 grid grid-cols-4 gap-2">
      {values.map((v) => (
        <button key={v} type="button" onClick={() => onPick(v)}
          className={cn('h-10 rounded-full border text-[13px] font-semibold transition-colors', v === value ? 'border-gold/70 bg-gold/10 text-gold' : 'border-line-strong bg-surface text-ink-2')}>
          {format(v)}
        </button>
      ))}
    </div>
  )
}

/** Green "ADAEZE OKONKWO · …" lookup result. */
export function NameMatch({ name, sub }: { name?: string; sub?: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {name && (
        <m.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
          <div className="mt-3 flex items-center gap-3 rounded-[14px] border border-green/30 bg-green/10 px-3.5 py-3">
            <CircleCheck className="size-[18px] shrink-0 text-green" />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold text-green">{name}</span>
              {sub && <span className="block truncate text-[12px] text-green/80">{sub}</span>}
            </span>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}

export function Note({ tone = 'blue', children, className }: { tone?: 'blue' | 'amber' | 'gold'; children: ReactNode; className?: string }) {
  const Icon = tone === 'amber' ? TriangleAlert : Info
  const cls = { blue: 'border-blue/30 bg-blue/10 text-blue', amber: 'border-amber/30 bg-amber/10 text-amber', gold: 'border-gold/30 bg-gold/10 text-gold' }[tone]
  return (
    <div className={cn('flex gap-3 rounded-[14px] border p-3.5 text-[13px] leading-snug', cls, className)}>
      <Icon className="mt-px size-4 shrink-0" />{children}
    </div>
  )
}

/** Selectable tile (network, provider, brand). */
export function Tile({ on, onClick, children, className }: { on?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <m.button type="button" whileTap={{ scale: 0.96 }} onClick={onClick}
      className={cn('flex flex-col items-center justify-center gap-2 rounded-[14px] border bg-surface py-3 text-[12.5px] font-medium transition-colors', on ? 'border-gold/80 bg-gold/[0.06] text-ink' : 'border-line text-ink-2', className)}>
      {children}
    </m.button>
  )
}

/** Pick list shown in a sheet (discos, brands…). */
export function PickList<T extends string>({ items, value, onPick, render }: { items: readonly T[]; value: T; onPick: (v: T) => void; render?: (v: T) => ReactNode }) {
  return (
    <div className="max-h-[55vh] overflow-y-auto">
      {items.map((it, i) => (
        <button key={it} type="button" onClick={() => onPick(it)} className={cn('flex w-full items-center py-3.5 text-left text-[15px] font-medium', i > 0 && 'border-t border-line')}>
          <span className="flex-1">{render ? render(it) : it}</span>
          {it === value && <CircleCheck className="size-[18px] text-gold" />}
        </button>
      ))}
    </div>
  )
}

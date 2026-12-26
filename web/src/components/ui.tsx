import {
  forwardRef, useEffect, useId, useRef, useState,
  type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type ComponentType,
} from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  ArrowLeft, Ban, Check, CheckCircle2, ChevronDown, ChevronRight, CircleDashed, Clock, Copy, Eye, EyeOff,
  Hourglass, Info, Loader2, Lock, MinusCircle, RotateCcw, ShieldAlert, Star, TriangleAlert, UserCheck, X, XCircle,
  ArrowUpRight, Inbox, type LucideIcon,
} from 'lucide-react'
import { cn, copy as copyText } from '@/lib/utils'
import { toast } from 'sonner'
import type { TxStatus } from '@/store/app'

/* ───────────────────────── Button ───────────────────────── */

type BtnVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'danger' | 'success' | 'pill' | 'link'
type BtnSize = 'sm' | 'md' | 'lg' | 'icon'

const btnBase =
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-display font-semibold transition-[background,color,border,box-shadow,transform] duration-200 ease-out active:scale-[0.97] disabled:opacity-45 disabled:active:scale-100 overflow-hidden'
const btnVariants: Record<BtnVariant, string> = {
  primary: 'bg-gold text-on-gold hover:bg-[#e2bd75] shadow-[0_0_0_0_#d5ad6200] hover:shadow-[0_8px_30px_-8px_#d5ad6299]',
  secondary: 'bg-surface-3 text-ink border border-line-strong hover:bg-line',
  outline: 'border border-line-strong text-ink bg-transparent hover:bg-surface-2 hover:border-ink-3',
  ghost: 'text-ink-2 hover:text-ink hover:bg-surface-2',
  destructive: 'bg-red text-white hover:bg-[#f05a5f]',
  danger: 'border border-red/70 text-red bg-transparent hover:bg-red-soft',
  success: 'bg-green text-on-gold hover:bg-[#2fd896]',
  pill: 'bg-gold text-on-gold rounded-full hover:bg-[#e2bd75]',
  link: 'text-gold hover:text-[#e8c27c] px-0 h-auto',
}
const btnSizes: Record<BtnSize, string> = {
  sm: 'h-9 px-3.5 text-[13px] rounded-[9px]',
  md: 'h-11 px-5 text-sm rounded-[10px]',
  lg: 'h-12 px-6 text-[15px] rounded-[10px]',
  icon: 'h-10 w-10 rounded-[10px]',
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant
  size?: BtnSize
  icon?: LucideIcon
  iconRight?: LucideIcon
  loading?: boolean
  to?: string
  block?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', icon: Icon, iconRight: IconR, loading, to, block, className, children, ...rest }, ref,
) {
  const cls = cn(btnBase, btnVariants[variant], variant !== 'link' && btnSizes[size], block && 'w-full', className)
  const inner = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4 shrink-0" strokeWidth={2} />}
      {children}
      {IconR && <IconR className="size-4 shrink-0" strokeWidth={2} />}
    </>
  )
  if (to) return <Link to={to} className={cls}>{inner}</Link>
  return (
    <button ref={ref} className={cls} disabled={loading || rest.disabled} {...rest}>
      {inner}
    </button>
  )
})

/* ───────────────────────── Badges ───────────────────────── */

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'gold' | 'neutral' | 'verified'
const toneCls: Record<Tone, string> = {
  green: 'bg-green-soft text-green',
  amber: 'bg-amber-soft text-amber',
  red: 'bg-red-soft text-red',
  blue: 'bg-blue-soft text-blue',
  gold: 'bg-gold-soft text-gold',
  neutral: 'bg-surface-3 text-ink-2',
  verified: 'border border-gold/80 text-gold bg-gold/5',
}

export function Badge({ tone = 'neutral', icon: Icon, children, className, pulse }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string; pulse?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-xs font-semibold font-display whitespace-nowrap', toneCls[tone], className)}>
      {pulse && <span className="relative flex size-1.5"><span className="absolute inset-0 animate-ping rounded-full bg-current opacity-60" /><span className="relative size-1.5 rounded-full bg-current" /></span>}
      {Icon && <Icon className="size-3.5" strokeWidth={2.2} />}
      {children}
    </span>
  )
}

export const Verified = ({ className, compact }: { className?: string; compact?: boolean }) =>
  compact ? (
    <span title="Verified" aria-label="Verified" role="img"
      className={cn('relative inline-grid size-[18px] shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#f0cf8a] to-gold-deep text-on-gold shadow-[0_0_0_3px_#d5ad6222,0_2px_8px_-2px_#d5ad6299]', className)}>
      <Check className="size-[11px]" strokeWidth={3.2} />
    </span>
  ) : (
    <Badge tone="verified" icon={CheckCircle2} className={cn('shrink-0 py-[2px] text-[11px]', className)}>Verified</Badge>
  )

export const statusMeta: Record<TxStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  completed: { label: 'Completed', tone: 'green', icon: CheckCircle2 },
  processing: { label: 'Processing', tone: 'amber', icon: Hourglass },
  reserved: { label: 'Funds Reserved', tone: 'green', icon: Lock },
  awaiting_seller: { label: 'Awaiting Seller Confirmation', tone: 'amber', icon: UserCheck },
  awaiting_buyer: { label: 'Awaiting Buyer Payment', tone: 'amber', icon: Clock },
  disputed: { label: 'Disputed', tone: 'red', icon: TriangleAlert },
  refunded: { label: 'Refunded to Buyer', tone: 'blue', icon: RotateCcw },
  released: { label: 'Released to Seller', tone: 'green', icon: ArrowUpRight },
  cancelled: { label: 'Cancelled', tone: 'neutral', icon: XCircle },
  failed: { label: 'Payment failed', tone: 'red', icon: XCircle },
  awaiting_agent: { label: 'Awaiting agent', tone: 'amber', icon: Clock },
}
export const StatusBadge = ({ status, className, label }: { status: TxStatus; className?: string; label?: string }) => {
  const s = statusMeta[status]
  return <Badge tone={s.tone} icon={s.icon} className={className}>{label ?? s.label}</Badge>
}

/* ───────────────────────── Avatar & icon boxes ───────────────────────── */

export function Avatar({ name, size = 40, className, src, online }: { name: string; size?: number; className?: string; src?: string; online?: boolean }) {
  const words = name.split(/[\s_.-]+/).filter(Boolean)
  const camel = words.length === 1 ? words[0]!.match(/[A-Z]/g) ?? [] : []
  const ini = (camel.length >= 2 ? camel.slice(0, 2).join('') : words.slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')) || '?'
  return (
    <span className={cn('relative inline-grid shrink-0 place-items-center rounded-full bg-surface-3 font-display font-semibold text-ink-2 ring-1 ring-line', className)} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {src ? <img src={src} alt="" className="size-full rounded-full object-cover" loading="lazy" /> : ini}
      {online && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-surface bg-green" />}
    </span>
  )
}

const iconTone: Record<Tone, string> = {
  green: 'bg-green-soft text-green', amber: 'bg-amber-soft text-amber', red: 'bg-red-soft text-red', blue: 'bg-blue-soft text-blue',
  gold: 'bg-gold-soft text-gold', neutral: 'bg-surface-3 text-ink-2', verified: 'bg-gold-soft text-gold',
}
export function IconBox({ icon: Icon, tone = 'gold', size = 40, className, solid }: { icon: LucideIcon | ComponentType<{ className?: string }>; tone?: Tone; size?: number; className?: string; solid?: boolean }) {
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-[10px]', solid ? 'bg-gold text-on-gold' : iconTone[tone], className)} style={{ width: size, height: size }}>
      <Icon className="size-[45%]" />
    </span>
  )
}

/* ───────────────────────── Panel (card with header) ───────────────────────── */

export function Panel({ title, sub, action, children, className, bodyClass, glow }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; bodyClass?: string; glow?: boolean }) {
  return (
    <section className={cn('card overflow-hidden', glow && 'gold-glow', className)}>
      {title && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h3 className="font-display text-[17px] font-semibold text-ink">{title}</h3>
            {sub && <p className="mt-0.5 text-[13px] text-ink-3">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={cn(title ? 'p-5' : '', bodyClass)}>{children}</div>
    </section>
  )
}

export function LinkMore({ to, children, onClick }: { to?: string; children: ReactNode; onClick?: () => void }) {
  const cls = 'group inline-flex items-center gap-1 text-[13px] font-semibold font-display text-gold hover:text-[#ecc684] shrink-0'
  const inner = <>{children}<ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" /></>
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button onClick={onClick} className={cls}>{inner}</button>
}

export function Row({ label, value, strong, valueClass, className }: { label: ReactNode; value: ReactNode; strong?: boolean; valueClass?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-4 py-2.5 text-sm', className)}>
      <span className="text-ink-2">{label}</span>
      <span className={cn('text-right font-medium text-ink num', strong && 'font-display text-xl font-bold', valueClass)}>{value}</span>
    </div>
  )
}

export function SectionHead({ title, sub, action, className }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-ink-2">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="group mb-5 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink">
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" /> {children}
    </Link>
  )
}

/* ───────────────────────── Banner / notice ───────────────────────── */

export function Notice({ tone = 'neutral', icon, title, children, className, action }: { tone?: Tone; icon?: LucideIcon; title: ReactNode; children?: ReactNode; className?: string; action?: ReactNode }) {
  const I = icon ?? (tone === 'amber' ? TriangleAlert : tone === 'red' ? ShieldAlert : tone === 'green' ? CheckCircle2 : Info)
  return (
    <div className={cn('flex gap-3.5 rounded-[14px] border border-line bg-surface-2 p-4', className)}>
      <IconBox icon={I} tone={tone === 'neutral' ? 'blue' : tone} size={34} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[15px] font-semibold text-ink">{title}</p>
        {children && <div className="mt-1 text-[13px] leading-relaxed text-ink-2">{children}</div>}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  )
}

const bannerTone: Record<string, string> = {
  amber: 'border-amber/70 bg-amber/[0.08]', blue: 'border-blue/70 bg-blue/[0.08]', green: 'border-green/60 bg-green/[0.07]',
  red: 'border-red/60 bg-red/[0.08]', neutral: 'border-line bg-surface-2', gold: 'border-gold/70 bg-gold/[0.06]',
}
export function StatusBanner({ tone, icon: Icon, title, children, right, className }: { tone: keyof typeof bannerTone; icon: LucideIcon; title: ReactNode; children?: ReactNode; right?: ReactNode; className?: string }) {
  const solid: Record<string, string> = { amber: 'bg-amber text-on-gold', blue: 'bg-blue text-white', green: 'bg-green text-on-gold', red: 'bg-red text-white', neutral: 'bg-surface-3 text-ink-2', gold: 'bg-gold text-on-gold' }
  return (
    <div className={cn('flex items-center gap-4 rounded-[16px] border p-5', bannerTone[tone], className)}>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', solid[tone])}><Icon className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-display font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-[13px] text-ink-2">{children}</div>}
      </div>
      {right}
    </div>
  )
}

/* ───────────────────────── Empty state ───────────────────────── */

export function Empty({ icon: Icon = Inbox, title, children, action, className }: { icon?: LucideIcon; title: ReactNode; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-14 text-center', className)}>
      <span className="grid size-14 place-items-center rounded-full bg-surface-3 text-ink-2"><Icon className="size-6" /></span>
      <p className="mt-5 font-display text-[17px] font-semibold">{title}</p>
      {children && <p className="mt-1.5 max-w-sm text-sm text-ink-2">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

/* ───────────────────────── Form controls ───────────────────────── */

export function Label({ children, htmlFor, className }: { children: ReactNode; htmlFor?: string; className?: string }) {
  return <label htmlFor={htmlFor} className={cn('mb-2 block text-[13px] font-medium text-ink', className)}>{children}</label>
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  icon?: LucideIcon
  hint?: ReactNode
  error?: string | false
  valid?: boolean
  right?: ReactNode
  wrapClass?: string
}
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, icon: Icon, hint, error, valid, right, wrapClass, className, type, id, ...rest }, ref) {
  const auto = useId()
  const fid = id ?? auto
  const [show, setShow] = useState(false)
  const isPw = type === 'password'
  return (
    <div className={wrapClass}>
      {label && <Label htmlFor={fid}>{label}</Label>}
      <div
        className={cn(
          'group flex h-12 items-center gap-3 rounded-[10px] border bg-surface-2 px-4 transition-[border,box-shadow] focus-within:border-gold focus-within:shadow-[0_0_0_4px_#d5ad6218]',
          error ? 'border-red/80' : 'border-line',
        )}
      >
        {Icon && <Icon className="size-[18px] shrink-0 text-ink-3 group-focus-within:text-gold transition-colors" />}
        <input ref={ref} id={fid} type={isPw && show ? 'text' : type} className={cn('h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-3 outline-none', className)} {...rest} />
        {isPw && (
          <button type="button" onClick={() => setShow((v) => !v)} className="text-ink-3 hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        )}
        {!isPw && valid && <CheckCircle2 className="size-[18px] text-green" />}
        {right}
      </div>
      {(error || hint) && <p className={cn('mt-1.5 text-xs', error ? 'text-red' : 'text-ink-3')}>{error || hint}</p>}
    </div>
  )
})

export function Textarea({ label, className, ...rest }: InputHTMLAttributes<HTMLTextAreaElement> & { label?: string; rows?: number }) {
  return (
    <div>
      {label && <Label>{label}</Label>}
      <textarea className={cn('min-h-[88px] w-full resize-none rounded-[10px] border border-line bg-surface-2 p-4 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-gold focus:shadow-[0_0_0_4px_#d5ad6218] transition-[border,box-shadow]', className)} {...rest} />
    </div>
  )
}

export function Select<T extends string>({ value, onChange, options, icon: Icon, className, label }: { value: T; onChange: (v: T) => void; options: readonly T[] | { value: T; label: string }[]; icon?: LucideIcon; className?: string; label?: string }) {
  const opts = (options as (T | { value: T; label: string })[]).map((o) => (typeof o === 'string' ? { value: o, label: o } : o))
  return (
    <div className={className}>
      {label && <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">{label}</p>}
      <div className="relative flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3.5 transition-colors focus-within:border-gold hover:border-line-strong">
        {Icon && <Icon className="size-4 shrink-0 text-ink-3" />}
        <select value={value} onChange={(e) => onChange(e.target.value as T)} className="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-6 text-sm text-ink outline-none">
          {opts.map((o) => <option key={o.value} value={o.value} className="bg-surface-2">{o.label}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 size-4 text-ink-3" />
      </div>
    </div>
  )
}

export function Checkbox({ checked, onChange, children, className }: { checked: boolean; onChange: (v: boolean) => void; children?: ReactNode; className?: string }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 text-[13px] text-ink-2 select-none', className)}>
      <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cn('mt-[1px] grid size-5 shrink-0 place-items-center rounded-[5px] border transition-colors', checked ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface-2 hover:border-ink-3')}>
        <AnimatePresence>{checked && <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Check className="size-3.5" strokeWidth={3} /></m.span>}</AnimatePresence>
      </button>
      {children && <span onClick={() => onChange(!checked)}>{children}</span>}
    </label>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300', on ? 'bg-green' : 'bg-surface-3 ring-1 ring-line-strong')}>
      <m.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow', on ? 'right-0.5' : 'left-0.5')} />
    </button>
  )
}

export function Radio({ on }: { on: boolean }) {
  return (
    <span className={cn('grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors', on ? 'border-gold' : 'border-line-strong')}>
      <AnimatePresence>{on && <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="size-2.5 rounded-full bg-gold" />}</AnimatePresence>
    </span>
  )
}

/** Selectable option card (deposit method, bank account, payment method) */
export function OptionCard({ selected, onClick, icon, title, sub, meta, disabled }: { selected: boolean; onClick: () => void; icon: LucideIcon; title: ReactNode; sub?: ReactNode; meta?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={cn('flex w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-all duration-200',
        selected ? 'border-gold bg-gold/[0.08] shadow-[inset_0_0_0_1px_#d5ad6244]' : 'border-line bg-surface-2 hover:border-line-strong hover:bg-[#232323]')}>
      <IconBox icon={icon} solid={selected} tone="neutral" size={38} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[15px] font-semibold text-ink">{title}</span>
        {sub && <span className="block truncate text-xs text-ink-3">{sub}</span>}
      </span>
      {meta && <span className="text-xs text-ink-3">{meta}</span>}
      <Radio on={selected} />
    </button>
  )
}

export function Chip({ active, onClick, children, icon: Icon }: { active?: boolean; onClick?: () => void; children: ReactNode; icon?: LucideIcon }) {
  return (
    <button type="button" onClick={onClick}
      className={cn('inline-flex h-8 items-center gap-1.5 rounded-[8px] border px-3 text-[13px] font-medium transition-colors num',
        active ? 'border-gold/80 bg-gold-soft text-gold' : 'border-line bg-surface-2 text-ink-2 hover:text-ink hover:border-line-strong')}>
      {Icon && <Icon className="size-3.5" />}{children}
    </button>
  )
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex h-7 items-center rounded-[7px] bg-surface-3 px-2.5 text-xs font-medium text-ink-2', className)}>{children}</span>
}

/* ───────────────────────── Tabs (animated underline) ───────────────────────── */

export function Tabs<T extends string>({ tabs, value, onChange, className, id = 'tabs' }: { tabs: readonly (T | { value: T; label: ReactNode })[]; value: T; onChange: (v: T) => void; className?: string; id?: string }) {
  const items = tabs.map((t) => (typeof t === 'string' ? { value: t, label: t } : t))
  return (
    <div className={cn('flex gap-7 border-b border-line', className)} role="tablist">
      {items.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} onClick={() => onChange(t.value)}
          className={cn('relative pb-3 text-[15px] font-medium transition-colors', value === t.value ? 'text-gold' : 'text-ink-2 hover:text-ink')}>
          {t.label}
          {value === t.value && <m.span layoutId={`${id}-underline`} className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-gold" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
        </button>
      ))}
    </div>
  )
}

export function Segmented<T extends string>({ options, value, onChange, id = 'seg', tone = 'gold', className }: { options: readonly { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; id?: string; tone?: 'gold' | 'green' | 'red'; className?: string }) {
  return (
    <div className={cn('inline-flex rounded-[12px] border border-line bg-surface p-1', className)}>
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={cn('relative h-9 rounded-[9px] px-6 text-sm font-semibold font-display transition-colors', value === o.value ? (tone === 'red' ? 'text-white' : 'text-on-gold') : 'text-ink-2 hover:text-ink')}>
          {value === o.value && <m.span layoutId={`${id}-pill`} className={cn('absolute inset-0 rounded-[9px]', tone === 'green' ? 'bg-green' : tone === 'red' ? 'bg-red' : 'bg-gold')} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ───────────────────────── OTP / PIN ───────────────────────── */

export function OtpInput({ length = 6, value, onChange, mask, size = 62, autoFocus = true, error }: { length?: number; value: string; onChange: (v: string) => void; mask?: boolean; size?: number; autoFocus?: boolean; error?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  useEffect(() => { if (autoFocus) refs.current[Math.min(value.length, length - 1)]?.focus() }, []) // eslint-disable-line
  const set = (i: number, ch: string) => {
    const arr = value.padEnd(length, ' ').split('')
    arr[i] = ch
    const next = arr.join('').replace(/\s+$/g, '').replace(/ /g, '')
    onChange(next.slice(0, length))
  }
  return (
    <m.div className="flex gap-2.5" animate={error ? { x: [0, -8, 8, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}>
      {Array.from({ length }).map((_, i) => {
        const ch = value[i] ?? ''
        const active = i === value.length
        return (
          <input key={i} ref={(el) => { refs.current[i] = el }} inputMode="numeric" maxLength={1} value={mask && ch ? '•' : ch} aria-label={`Digit ${i + 1}`}
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, '').slice(-1)
              if (!d) return
              set(i, d)
              refs.current[i + 1]?.focus()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') { e.preventDefault(); if (ch) set(i, ''); else if (i > 0) { set(i - 1, ''); refs.current[i - 1]?.focus() } }
              if (e.key === 'ArrowLeft') refs.current[i - 1]?.focus()
              if (e.key === 'ArrowRight') refs.current[i + 1]?.focus()
            }}
            onPaste={(e) => {
              e.preventDefault()
              const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
              onChange(d); refs.current[Math.min(d.length, length - 1)]?.focus()
            }}
            onFocus={(e) => e.target.select()}
            style={{ width: size, height: size }}
            className={cn('rounded-[10px] border bg-surface-2 text-center font-display text-2xl font-semibold outline-none transition-[border,box-shadow,background] caret-gold',
              error ? 'border-red' : ch ? (mask ? 'border-gold text-gold' : 'border-line-strong') : active ? 'border-gold shadow-[0_0_0_4px_#d5ad6218]' : 'border-line', 'focus:border-gold focus:shadow-[0_0_0_4px_#d5ad6218]')}
          />
        )
      })}
    </m.div>
  )
}

/* ───────────────────────── Amount input ───────────────────────── */

export function AmountInput({ value, onChange, currency = 'NGN', symbol = '₦', readOnly, autoFocus }: { value: string; onChange?: (v: string) => void; currency?: string; symbol?: string; readOnly?: boolean; autoFocus?: boolean }) {
  return (
    <div className={cn('flex h-16 items-center gap-3 rounded-[12px] border bg-surface-2 px-5 transition-[border,box-shadow]', readOnly ? 'border-line' : 'border-gold/80 focus-within:shadow-[0_0_0_4px_#d5ad6218]')}>
      {symbol && <span className="font-display text-[26px] font-semibold text-ink-3">{symbol}</span>}
      <input value={value} readOnly={readOnly} autoFocus={autoFocus} inputMode="decimal" placeholder="0.00"
        onChange={(e) => onChange?.(e.target.value)}
        className="min-w-0 flex-1 bg-transparent font-display text-[26px] font-semibold text-ink outline-none placeholder:text-ink-3 num" />
      <span className="flex items-center gap-1.5 rounded-[8px] bg-surface-3 px-3 py-1.5 text-[13px] font-semibold">{currency}</span>
    </div>
  )
}

/* ───────────────────────── Copy button ───────────────────────── */

export function CopyBtn({ text, label = 'Copy', small }: { text: string; label?: string; small?: boolean }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" onClick={async () => { await copyText(text); setDone(true); toast.success('Copied to clipboard', { description: text }); setTimeout(() => setDone(false), 1600) }}
      className={cn('inline-flex items-center gap-1.5 rounded-[8px] text-ink-2 transition-colors hover:text-ink', small ? 'p-1' : 'bg-surface-3 px-3 py-1.5 text-[13px] font-medium')} aria-label="Copy">
      <AnimatePresence mode="wait" initial={false}>
        <m.span key={String(done)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
          {done ? <Check className="size-3.5 text-green" /> : <Copy className="size-3.5" />}
        </m.span>
      </AnimatePresence>
      {!small && (done ? 'Copied' : label)}
    </button>
  )
}

/* ───────────────────────── Modal ───────────────────────── */

export function Modal({ open, onClose, children, width = 520 }: { open: boolean; onClose: () => void; children: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.documentElement.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', k); document.documentElement.style.overflow = '' }
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <m.div className="fixed inset-0 z-[80] grid place-items-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <m.div className="absolute inset-0 bg-black/70 backdrop-blur-[6px]" onClick={onClose} />
          <m.div role="dialog" aria-modal className="relative w-full rounded-[20px] border border-line-strong bg-surface p-7 shadow-[0_40px_120px_-20px_#000]" style={{ maxWidth: width }}
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.97 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
            <button onClick={onClose} className="absolute top-5 right-5 rounded-md p-1 text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Close"><X className="size-4" /></button>
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}

/* ───────────────────────── Stepper ───────────────────────── */

export function Stepper({ steps, current, tone = 'gold' }: { steps: string[]; current: number; tone?: 'gold' | 'red' }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      {steps.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <div key={s} className={cn('flex items-center gap-3', i < steps.length - 1 && 'flex-1')}>
            <span className={cn('grid size-[26px] shrink-0 place-items-center rounded-full text-xs font-bold transition-colors',
              done ? (tone === 'red' ? 'border border-red text-red' : 'border border-green text-green') : active ? (tone === 'red' ? 'bg-red text-white' : 'bg-gold text-on-gold') : 'border border-line-strong text-ink-3')}>
              {done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn('text-sm whitespace-nowrap', active ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-ink-3')}>{s}</span>
            {i < steps.length - 1 && (
              <span className="relative h-px flex-1 bg-line-strong">
                <m.span className={cn('absolute inset-y-0 left-0', tone === 'red' ? 'bg-red' : 'bg-green')} initial={false} animate={{ width: done ? '100%' : '0%' }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} />
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ───────────────────────── Timeline ───────────────────────── */

export type TLItem = { title: ReactNode; body?: ReactNode; time?: string; state: 'done' | 'active' | 'todo' | 'sent' | 'fail'; icon?: LucideIcon }
export function Timeline({ items }: { items: TLItem[] }) {
  return (
    <ol className="relative">
      {items.map((it, i) => {
        const last = i === items.length - 1
        const dot = {
          done: 'bg-green-soft text-green', active: 'bg-gold-soft text-gold', todo: 'bg-surface-3 text-ink-3', sent: 'bg-blue-soft text-blue', fail: 'bg-red-soft text-red',
        }[it.state]
        const I = it.icon ?? (it.state === 'done' ? Check : it.state === 'active' ? Loader2 : it.state === 'fail' ? X : CircleDashed)
        return (
          <m.li key={i} className="relative flex gap-4 pb-8 last:pb-0" initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.4 }}>
            {!last && <span className={cn('absolute top-7 bottom-0 left-[11px] w-px', it.state === 'done' || it.state === 'sent' ? 'bg-green/40' : 'bg-line-strong')} />}
            <span className={cn('relative z-10 grid size-6 shrink-0 place-items-center rounded-full', dot)}>
              <I className={cn('size-3.5', it.state === 'active' && 'animate-spin [animation-duration:2.4s]')} strokeWidth={2.5} />
            </span>
            <div className="min-w-0 flex-1 -mt-0.5">
              <div className="flex items-start justify-between gap-4">
                <p className={cn('font-display text-[15px] font-semibold', it.state === 'todo' ? 'text-ink-2' : 'text-ink')}>{it.title}</p>
                <span className="font-mono text-[11px] text-ink-3">{it.time ?? '–'}</span>
              </div>
              {it.body && <p className="mt-1 text-[13px] text-ink-2">{it.body}</p>}
            </div>
          </m.li>
        )
      })}
    </ol>
  )
}

/* ───────────────────────── Misc ───────────────────────── */

export const Divider = ({ className, label }: { className?: string; label?: string }) =>
  label ? (
    <div className={cn('flex items-center gap-4 text-xs text-ink-3', className)}><span className="h-px flex-1 bg-line" />{label}<span className="h-px flex-1 bg-line" /></div>
  ) : <hr className={cn('border-line', className)} />

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('skeleton', className)} />

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-ink-2', className)}>
      <Star className="size-3.5 text-gold" /> {value}
    </span>
  )
}

export { Ban, MinusCircle }

export function useCountdown(target: number) {
  const [left, setLeft] = useState(() => Math.max(0, Math.round((target - Date.now()) / 1000)))
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.round((target - Date.now()) / 1000))), 1000)
    return () => clearInterval(t)
  }, [target])
  return left
}

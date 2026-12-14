import { useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowLeft, Eye, EyeOff, CircleCheck, Delete, type LucideIcon } from 'lucide-react'
import { MobileNavContext } from '@/components/mobile'
import { BMark } from '@/components/brand'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------
   Public (signed-out) mobile screens — BS.pen M25/M26.
   No tab bar, so pinned actions sit on the bottom edge.
   ------------------------------------------------------------------ */

export function AuthScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <MobileNavContext.Provider value={false}>
      <div className={cn('mx-auto min-h-dvh w-full max-w-[480px] px-5 pt-[max(40px,env(safe-area-inset-top))]', className)}>{children}</div>
    </MobileNavContext.Provider>
  )
}

/** Back arrow, optional icon tile, 26px title and sub — top of every auth screen. */
export function AuthHead({ back = true, icon: Icon, logo, title, sub, center }: { back?: boolean | string | (() => void); icon?: LucideIcon; logo?: ReactNode; title?: ReactNode; sub?: ReactNode; center?: boolean }) {
  const nav = useNavigate()
  return (
    <div className={cn(center && 'text-center')}>
      <div className="relative flex h-[52px] items-center justify-between">
        {back && (
          <button type="button" aria-label="Back" onClick={() => (typeof back === 'function' ? back() : typeof back === 'string' ? nav(back) : nav(-1))}
            className="-ml-2 grid size-10 place-items-center rounded-full text-ink active:bg-surface-2">
            <ArrowLeft className="size-[22px]" />
          </button>
        )}
        {!logo && <BMark size={30} className="ml-auto rounded-[8px]" />}
      </div>
      {(Icon || logo) && (
        <m.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 22 }} className="mt-2 mb-4">
          {logo ?? (Icon && <span className="grid size-14 place-items-center rounded-[14px] bg-gold/[0.12] text-gold"><Icon className="size-6" strokeWidth={1.8} /></span>)}
        </m.div>
      )}
      {title && <m.h1 initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.35 }}
        className={cn('font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em]', !Icon && !logo && 'mt-2')}>{title}</m.h1>}
      {sub && <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-3">{sub}</p>}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; icon: LucideIcon; ok?: boolean; error?: string | false; password?: boolean }

/** 46px field with leading icon; password toggle or check on the right. */
export function MInput({ label, icon: Icon, ok, error, password, className, type, ...rest }: InputProps) {
  const [show, setShow] = useState(false)
  return (
    <label className={cn('block', className)}>
      <span className="mb-2 block text-[13px] text-ink-2">{label}</span>
      <span className={cn('flex h-[46px] items-center gap-3 rounded-[12px] border bg-surface px-3.5 transition-[border,box-shadow] focus-within:border-gold focus-within:shadow-[0_0_0_4px_#d5ad6214]',
        error ? 'border-red' : 'border-line-strong')}>
        <Icon className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.8} />
        <input {...rest} type={password ? (show ? 'text' : 'password') : type}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3/70" />
        {password ? (
          <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="text-ink-3 active:text-ink">
            {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
          </button>
        ) : ok ? <CircleCheck className="size-[18px] text-ink-3" strokeWidth={1.8} /> : null}
      </span>
      {error && <span className="mt-1.5 block text-xs text-red">{error}</span>}
    </label>
  )
}

/** Gold square checkbox from M26.1 / M26.3. */
export function MCheck({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-start gap-3 text-left text-[13.5px] leading-snug text-ink-2">
      <span className={cn('mt-px grid size-5 shrink-0 place-items-center rounded-[6px] border transition-colors', checked ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface')}>
        {checked && <svg viewBox="0 0 12 12" className="size-3"><path d="M2.5 6.2 5 8.5l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      </span>
      <span>{children}</span>
    </button>
  )
}

/** Four-segment password meter (M26.1). */
export function Strength({ pw }: { pw: string }) {
  const score = [pw.length >= 10, /\d/.test(pw), /[^A-Za-z0-9]/.test(pw), /[a-z]/.test(pw) && /[A-Z]/.test(pw)].filter(Boolean).length
  if (!pw) return null
  const [label, color] = score <= 1 ? ['Weak', 'bg-red text-red'] : score === 2 ? ['Fair', 'bg-amber text-amber'] : score === 3 ? ['Good', 'bg-gold text-gold'] : ['Strong', 'bg-green text-green']
  return (
    <div className="flex items-center gap-1.5">
      {[0, 1, 2, 3].map((i) => <span key={i} className={cn('h-1 flex-1 rounded-full transition-colors duration-300', i < score ? color.split(' ')[0] : 'bg-surface-3')} />)}
      <span className={cn('ml-1.5 w-12 text-right text-xs font-semibold', color.split(' ')[1])}>{label}</span>
    </div>
  )
}

/** 1–9 . 0 ⌫ keypad used by the passcode screen. */
export function PinPad({ onKey }: { onKey: (k: string) => void }) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del']
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {keys.map((k) => (
        <button key={k} type="button" aria-label={k === 'del' ? 'Delete' : k} onClick={() => onKey(k)}
          className="grid h-[54px] place-items-center rounded-[12px] border border-line bg-surface font-display text-[21px] font-medium text-ink transition-transform active:scale-95 active:bg-surface-2">
          {k === 'del' ? <Delete className="size-5" /> : k}
        </button>
      ))}
    </div>
  )
}

/** OTP box size that fits six boxes (10px gaps) inside the 20px gutters. */
export const otpSize = () => Math.max(40, Math.min(54, Math.floor((Math.min(window.innerWidth, 480) - 40 - 50) / 6)))

export const emailOk =(e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)

import { createContext, useContext, useId, type ReactNode } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BMark } from './brand'

/* ------------------------------------------------------------------
   Mobile building blocks (BS.pen M25–M40, 390pt frames)
   ------------------------------------------------------------------ */

/** True when the bottom tab bar is showing, so pinned actions sit above it. */
export const MobileNavContext = createContext(true)
export const useHasTabBar = () => useContext(MobileNavContext)

/** Logo with the BLACKSTREET wordmark beside it — used wherever the mark shows on mobile. */
export function MBrand({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2', className)}>
      <BMark size={size} className="rounded-[8px]" />
      <span className="font-display text-[13px] font-extrabold tracking-[0.14em] text-ink">BLACKSTREET</span>
    </span>
  )
}

/**
 * Fintech line-art behind the balance cards: contour rings, a dot grid and a
 * rising price line that draws itself in. Sits behind the card content
 * (the card needs 'isolate') and follows the accent colour in both themes.
 */
export function HeroSketch() {
  const id = useId().replace(/:/g, '')
  const line = 'M0 178 C 30 172, 48 150, 78 156 S 128 176, 158 148 S 206 116, 236 128 S 284 96, 332 64'
  return (
    <svg aria-hidden viewBox="0 0 350 210" preserveAspectRatio="xMaxYMax slice" className="pointer-events-none absolute inset-0 -z-10 size-full text-gold">
      <defs>
        <linearGradient id={'f' + id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={'g' + id} cx="1" cy="0" r="0.9">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="350" height="210" fill={'url(#g' + id + ')'} />
      {/* contour rings, top right */}
      <g fill="none" stroke="currentColor" strokeOpacity="0.2">
        {[46, 78, 110, 142].map((r) => <circle key={r} cx="352" cy="-6" r={r} />)}
      </g>
      {/* dot grid */}
      <g fill="currentColor" fillOpacity="0.28">
        {Array.from({ length: 24 }, (_, i) => <circle key={i} cx={196 + (i % 6) * 12} cy={20 + Math.floor(i / 6) * 12} r="1.1" />)}
      </g>
      {/* price line + area */}
      <m.path d={line + ' L350 210 L0 210 Z'} fill={'url(#f' + id + ')'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} />
      <m.path d={line} fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />
      <m.circle cx="332" cy="64" r="3.5" fill="currentColor" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2 }} />
      <m.circle cx="332" cy="64" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.5"
        animate={{ r: [3.5, 12], opacity: [0.7, 0] }} transition={{ delay: 1.4, duration: 1.8, repeat: Infinity }} />
    </svg>
  )
}

/** Round 40px header button (bell, filters, history…). */
export function MIconBtn({ icon: Icon, onClick, label, dot, className }: { icon: LucideIcon; onClick?: () => void; label: string; dot?: boolean; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label}
      className={cn('relative grid size-10 shrink-0 place-items-center rounded-full border border-line-strong bg-surface/80 text-ink active:scale-95 transition-transform', className)}>
      <Icon className="size-[18px]" strokeWidth={1.9} />
      {dot && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-gold ring-2 ring-bg" />}
    </button>
  )
}

/**
 * Screen header.
 * - `back`: shows the arrow (true = history back, string = route) with a 19px title — sub-screens.
 * - otherwise a large 22px title — tab roots (Wallet, P2P Market…).
 */
export function MHeader({ title, back, right, sub }: { title: ReactNode; back?: boolean | string | (() => void); right?: ReactNode; sub?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="m-head sticky top-0 z-30 -mx-5 mb-4 bg-bg/85 px-5 pt-[max(10px,env(safe-area-inset-top))] pb-2 backdrop-blur-xl">
      {/* Row 1 — logo, with the screen's actions on the right */}
      <div className="m-brand-row flex h-10 items-center justify-between">
        <MBrand />
        {right && <div className="flex shrink-0 items-center gap-2.5">{right}</div>}
      </div>
      {/* Row 2 — title under the logo */}
      <div className="mt-2.5 flex items-center gap-2">
        {back && (
          <button type="button" aria-label="Back" onClick={() => (typeof back === 'function' ? back() : typeof back === 'string' ? nav(back) : nav(-1))} className="-ml-2 grid size-9 shrink-0 place-items-center rounded-full text-ink active:bg-surface-2">
            <ArrowLeft className="size-[22px]" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className={cn('truncate font-display font-bold tracking-[-0.01em]', back ? 'text-[20px]' : 'text-[24px]')}>{title}</h1>
          {sub && <p className="truncate text-xs text-ink-3">{sub}</p>}
        </div>
      </div>
    </header>
  )
}

/** Primary action pinned to the bottom of the screen (above the tab bar when it shows). */
export function MBottomAction({ children, className }: { children: ReactNode; className?: string }) {
  const tabs = useHasTabBar()
  return (
    <>
      <div aria-hidden className="m-bottom-spacer h-[92px]" />
      <div className={cn('m-bottom fixed inset-x-0 z-30 bg-gradient-to-t from-bg via-bg/95 to-transparent px-5 pt-6 pb-3', className)}
        style={{ bottom: tabs ? 'calc(82px + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)' }}>
        <div className="mx-auto flex max-w-[440px] gap-3">{children}</div>
      </div>
    </>
  )
}

/** Small uppercase label above a group ("TODAY", "Deposit method"…). */
export const MLabel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn('mb-2 text-[13px] text-ink-2', className)}>{children}</p>
)

/** Section title row ("Active escrow · View all"). */
export function MSection({ title, action, onAction, children, className }: { title: string; action?: string; onAction?: () => void; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mt-6', className)}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-[17px] font-bold">{title}</h2>
        {action && <button type="button" onClick={onAction} className="text-[13px] font-semibold text-gold">{action}</button>}
      </div>
      {children}
    </section>
  )
}

/** The square icon tiles used for quick actions (Deposit / Withdraw / Transfer / P2P). */
export function MQuickAction({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-2 active:scale-95 transition-transform">
      <span className="grid size-[54px] place-items-center rounded-[14px] border border-line-strong bg-surface-2 text-gold">
        <Icon className="size-5" strokeWidth={1.9} />
      </span>
      <span className="text-xs font-medium text-ink-2">{label}</span>
    </button>
  )
}

/** Card row: icon tile · title/sub · right column. */
export function MRow({ icon: Icon, iconTone = 'text-gold', title, sub, right, onClick, className }: { icon?: LucideIcon; iconTone?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; className?: string }) {
  const C = onClick ? 'button' : 'div'
  return (
    <C type={onClick ? 'button' : undefined} onClick={onClick}
      className={cn('flex w-full items-center gap-3.5 rounded-[14px] border border-line bg-surface p-3.5 text-left', onClick && 'active:bg-surface-2 transition-colors', className)}>
      {Icon && <span className={cn('grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3', iconTone)}><Icon className="size-[18px]" /></span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        {sub && <span className="block truncate text-xs text-ink-3">{sub}</span>}
      </span>
      {right && <span className="shrink-0 text-right">{right}</span>}
    </C>
  )
}

/** Full-width two-option switch (Naira | Crypto, Assets | Activity…). */
export function MSwitch<T extends string>({ options, value, onChange, tone = 'gold' }: { options: readonly { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; tone?: 'gold' | 'green' | 'red' }) {
  const on = tone === 'green' ? 'bg-green text-on-gold' : tone === 'red' ? 'bg-red text-white' : 'bg-gold text-on-gold'
  return (
    <div className="flex rounded-[14px] border border-line bg-surface p-1">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cn('h-10 flex-1 rounded-[10px] font-display text-[15px] font-semibold transition-colors', value === o.value ? on : 'text-ink-2')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Bottom sheet (pickers, PIN confirmation). */
export function MSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <m.div className="fixed inset-0 z-[90]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />
          <m.div role="dialog" aria-modal="true"
            className="absolute inset-x-0 bottom-0 mx-auto max-h-[88dvh] max-w-[480px] overflow-y-auto rounded-t-[24px] border-t border-line-strong bg-surface px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong" />
            {title && <h3 className="mb-4 font-display text-lg font-bold">{title}</h3>}
            {children}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}

/** Big centred amount entry ("AMOUNT TO WITHDRAW ₦ 400,000"). */
export function MAmount({ label, value, onChange, hint, currency = '₦', className }: { label: string; value: string; onChange: (v: string) => void; hint?: ReactNode; currency?: string; className?: string }) {
  return (
    <div className={cn('rounded-[18px] border border-line bg-surface px-4 py-5 text-center', className)}>
      <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{label}</p>
      <label className="mt-2 flex items-baseline justify-center gap-1.5 font-display font-bold">
        <span className="text-[28px] text-ink-3">{currency}</span>
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} style={{ width: `${Math.max(1, value.replace(/[,.]/g, "").length + value.replace(/[^,.]/g, "").length * 0.4)}ch` }}
          className="min-w-0 max-w-[250px] bg-transparent text-center text-[42px] leading-none tracking-[-0.02em] outline-none num" />
      </label>
      {hint && <div className="mt-2 text-xs text-ink-3">{hint}</div>}
    </div>
  )
}

/**
 * Desktop host for phone-first flows that only have mobile designs (bills,
 * gift cards): a centred column inside the desktop shell. See .desk-narrow in index.css.
 */
export function DesktopNarrow({ children }: { children: ReactNode }) {
  return (
    <MobileNavContext.Provider value={false}>
      <div className="desk-narrow mx-auto w-full max-w-[520px] px-5 pb-10">{children}</div>
    </MobileNavContext.Provider>
  )
}

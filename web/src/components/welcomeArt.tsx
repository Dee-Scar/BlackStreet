import { m } from 'motion/react'
import type { ReactNode } from 'react'
import { Lock, CheckCircle2, ShieldCheck, Star, BadgeCheck, Heart, Mic, TrendingUp, Users } from 'lucide-react'
import { cn } from '@/lib/utils'

/*
 * Illustrations for the welcome / onboarding screens. Everything is drawn with
 * theme tokens (gold, surface, ink…) so it works in dark and light mode, and
 * every loop is slow and soft so it reads as ambient, not busy.
 */

const glass = 'rounded-2xl border border-line-strong bg-surface/85 backdrop-blur-md shadow-[0_14px_34px_-14px_rgb(0_0_0/0.55)]'

function Float({ children, className, delay = 0, y = 7, d = 4.2 }: { children: ReactNode; className?: string; delay?: number; y?: number; d?: number }) {
  return (
    <m.div className={cn('absolute', className)} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1, y: [0, -y, 0] }}
      transition={{ opacity: { delay: 0.15 + delay * 0.4, duration: 0.5 }, scale: { delay: 0.15 + delay * 0.4, type: 'spring', stiffness: 260, damping: 18 }, y: { delay, duration: d, repeat: Infinity, ease: 'easeInOut' } }}>
      {children}
    </m.div>
  )
}

/** Tiny four-point stars that twinkle. */
export function Sparkles({ points, className }: { points: [number, number, number][]; className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      {points.map(([x, y, s], i) => (
        <m.svg key={i} viewBox="0 0 10 10" className="absolute text-gold" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s }}
          animate={{ opacity: [0.15, 1, 0.15], scale: [0.6, 1, 0.6], rotate: [0, 45, 0] }} transition={{ duration: 2.6 + (i % 3) * 0.7, delay: i * 0.45, repeat: Infinity, ease: 'easeInOut' }}>
          <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="currentColor" />
        </m.svg>
      ))}
    </div>
  )
}

function Coin({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn('grid size-9 place-items-center rounded-full bg-gradient-to-br from-gold to-gold-deep font-display text-[14px] font-extrabold text-on-gold shadow-[0_6px_16px_-6px_rgb(213_173_98/0.7)] ring-2 ring-gold/30', className)}>{label}</span>
  )
}

/* ───────────────────────── Slide 1 · Escrow ───────────────────────── */

export function EscrowScene() {
  const path = 'M62 66 C 62 112, 112 135, 150 135 S 238 158, 238 204'
  return (
    <div aria-hidden className="relative mx-auto h-[270px] w-[300px]">
      <svg viewBox="0 0 300 270" className="absolute inset-0 size-full text-gold">
        <path d={path} fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 6">
          <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite" />
        </path>
        <circle r="5" fill="currentColor">
          <animateMotion dur="3.6s" repeatCount="indefinite" path={path} keyPoints="0;0.5;0.5;1" keyTimes="0;0.4;0.6;1" calcMode="linear" />
        </circle>
        <circle r="9" fill="currentColor" fillOpacity="0.2">
          <animateMotion dur="3.6s" repeatCount="indefinite" path={path} keyPoints="0;0.5;0.5;1" keyTimes="0;0.4;0.6;1" calcMode="linear" />
        </circle>
      </svg>

      {/* orbiting currency coins */}
      <m.div className="absolute top-[135px] left-[150px] size-[160px] -translate-x-1/2 -translate-y-1/2" animate={{ rotate: 360 }} transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}>
        <div className="absolute inset-0 rounded-full border border-dashed border-gold/20" />
        {[['₦', 0], ['$', 120], ['₮', 240]].map(([l, a]) => (
          <div key={l} className="absolute top-1/2 left-1/2 size-0" style={{ transform: `rotate(${a}deg) translateY(-80px)` }}>
            <m.div className="-translate-x-1/2 -translate-y-1/2" animate={{ rotate: -360 }} transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}>
              <div style={{ transform: `rotate(${-Number(a)}deg)` }}><Coin label={String(l)} className="size-8 text-[13px]" /></div>
            </m.div>
          </div>
        ))}
      </m.div>

      {/* the vault */}
      <div className="absolute top-[135px] left-[150px] -translate-x-1/2 -translate-y-1/2">
        <m.span className="absolute inset-[-18px] rounded-[38px] bg-gold/20 blur-xl" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 3, repeat: Infinity }} />
        <m.span className="absolute inset-0 rounded-[30px] border-2 border-gold" animate={{ scale: [1, 1.35], opacity: [0.6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }} />
        <m.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          className="relative grid size-[92px] place-items-center rounded-[30px] bg-gradient-to-br from-gold via-gold to-gold-deep shadow-[0_18px_40px_-12px_rgb(213_173_98/0.65)]">
          <div className="absolute inset-[7px] rounded-[24px] border border-on-gold/15" />
          <ShieldCheck className="size-11 text-on-gold" strokeWidth={1.7} />
        </m.div>
      </div>

      <Float className="top-[14px] left-0" delay={0}>
        <div className={cn(glass, 'flex items-center gap-2.5 py-2 pr-3.5 pl-2')}>
          <span className="grid size-8 place-items-center rounded-full bg-blue-soft font-display text-[11px] font-bold text-blue">AO</span>
          <div className="leading-tight"><p className="text-[11.5px] font-semibold text-ink">You pay</p><p className="num text-[11px] text-ink-3">₦250,000</p></div>
        </div>
      </Float>
      <Float className="right-0 bottom-[18px]" delay={1.1}>
        <div className={cn(glass, 'flex items-center gap-2.5 py-2 pr-3.5 pl-2')}>
          <span className="grid size-8 place-items-center rounded-full bg-green-soft font-display text-[11px] font-bold text-green">KS</span>
          <div className="leading-tight"><p className="text-[11.5px] font-semibold text-ink">Seller gets</p><p className="num text-[11px] text-ink-3">155 USDT</p></div>
        </div>
      </Float>
      <Float className="top-[26px] right-[4px]" delay={0.6} y={5}>
        <div className={cn(glass, 'flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-gold')}><Lock className="size-3.5" />Funds reserved</div>
      </Float>
      <Float className="bottom-[40px] left-[6px]" delay={1.6} y={5}>
        <div className={cn(glass, 'flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-green')}><CheckCircle2 className="size-3.5" />Released safely</div>
      </Float>
      <Sparkles points={[[28, 30, 9], [72, 62, 7], [18, 58, 6], [84, 44, 10], [56, 12, 7]]} />
    </div>
  )
}

/* ───────────────────────── Slide 2 · Agents ───────────────────────── */

const pins: [number, number, string, number][] = [[128, 118, 'NG', 0], [102, 96, 'GH', 0.7], [178, 128, 'KE', 1.4], [140, 70, 'UK', 2.1]]

export function AgentsScene() {
  const dots: [number, number][] = []
  for (let x = 0; x < 154; x += 11) for (let y = 50; y < 215; y += 11) {
    const v = Math.sin(x * 0.045) + Math.cos(y * 0.06) + Math.sin((x + y) * 0.02)
    if (v > 0.55) dots.push([x, y])
  }
  return (
    <div aria-hidden className="relative mx-auto h-[270px] w-[300px]">
      <svg viewBox="0 0 300 270" className="absolute inset-0 size-full text-gold">
        <defs>
          <clipPath id="ws-globe"><circle cx="150" cy="132" r="80" /></clipPath>
          <radialGradient id="ws-shade" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0.02" />
          </radialGradient>
        </defs>
        <circle cx="150" cy="132" r="96" fill="currentColor" fillOpacity="0.06" />
        <circle cx="150" cy="132" r="80" fill="url(#ws-shade)" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
        <g clipPath="url(#ws-globe)" fill="none" stroke="currentColor" strokeOpacity="0.16">
          {[-50, -25, 0, 25, 50].map((d) => <ellipse key={d} cx="150" cy={132 + d} rx={Math.sqrt(80 * 80 - d * d)} ry="7" />)}
          {[80, 52, 24].map((rx) => <ellipse key={rx} cx="150" cy="132" rx={rx} ry="80" />)}
        </g>
        {/* land dots drift sideways = the globe turns */}
        <g clipPath="url(#ws-globe)">
          <g fill="currentColor" fillOpacity="0.5">
            <animateTransform attributeName="transform" type="translate" from="0 0" to="-154 0" dur="16s" repeatCount="indefinite" />
            {dots.map(([x, y]) => <circle key={`a${x}-${y}`} cx={x + 70} cy={y} r="1.6" />)}
            {dots.map(([x, y]) => <circle key={`b${x}-${y}`} cx={x + 224} cy={y} r="1.6" />)}
          </g>
        </g>
        {/* satellite ring */}
        <ellipse cx="150" cy="132" rx="122" ry="32" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="3 5" transform="rotate(-14 150 132)" />
        <g transform="rotate(-14 150 132)">
          <circle r="4.5" fill="currentColor">
            <animateMotion dur="7s" repeatCount="indefinite" path="M28 132 a122 32 0 1 0 244 0 a122 32 0 1 0 -244 0" />
          </circle>
        </g>
        {/* corridor pins */}
        {pins.map(([x, y, , d]) => (
          <g key={`${x}${y}`}>
            <circle cx={x} cy={y} r="4" fill="currentColor" fillOpacity="0.5">
              <animate attributeName="r" values="4;14" dur="2.4s" begin={`${d}s`} repeatCount="indefinite" />
              <animate attributeName="fill-opacity" values="0.5;0" dur="2.4s" begin={`${d}s`} repeatCount="indefinite" />
            </circle>
            <circle cx={x} cy={y} r="3.5" fill="currentColor" />
          </g>
        ))}
        <path d="M102 96 Q 112 92 128 118 M128 118 Q 152 110 178 128 M140 70 Q 124 90 128 118" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="3 4">
          <animate attributeName="stroke-dashoffset" from="14" to="0" dur="1.2s" repeatCount="indefinite" />
        </path>
      </svg>

      <Float className="top-[6px] left-[-4px]" delay={0.2}>
        <div className={cn(glass, 'flex items-center gap-2.5 py-2 pr-3 pl-2')}>
          <span className="relative grid size-9 place-items-center rounded-full bg-gold-soft font-display text-[12px] font-bold text-gold">TA
            <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-surface bg-green" /></span>
          <div className="leading-tight">
            <p className="flex items-center gap-1 text-[11.5px] font-semibold text-ink">Tunde A.<BadgeCheck className="size-3.5 text-gold" /></p>
            <p className="flex items-center gap-0.5 text-[10.5px] text-ink-3"><Star className="size-3 fill-gold text-gold" />4.9 · 1.2k jobs</p>
          </div>
        </div>
      </Float>
      <Float className="right-[-4px] bottom-[34px]" delay={1}>
        <div className={cn(glass, 'px-3 py-2')}>
          <p className="text-[10px] font-semibold tracking-wider text-ink-3 uppercase">Exness funded</p>
          <p className="mt-0.5 flex items-center gap-1 num text-[13px] font-bold text-ink">$500.00<CheckCircle2 className="size-3.5 text-green" /></p>
        </div>
      </Float>
      <Float className="top-[18px] right-[2px]" delay={0.7} y={5}>
        <div className={cn(glass, 'flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-gold')}>14 countries</div>
      </Float>
      <Float className="bottom-[6px] left-[22px]" delay={1.5} y={5}>
        <div className={cn(glass, 'flex -space-x-1.5 rounded-full p-1 pr-2.5')}>
          {['bg-blue-soft text-blue', 'bg-green-soft text-green', 'bg-gold-soft text-gold'].map((c, k) => (
            <span key={c} className={cn('grid size-6 place-items-center rounded-full border-2 border-surface font-display text-[8.5px] font-bold', c)}>{['IO', 'AM', 'KB'][k]}</span>
          ))}
          <span className="pl-3 text-[11px] leading-6 font-semibold text-ink-2">126 vetted</span>
        </div>
      </Float>
      <Sparkles points={[[12, 40, 8], [88, 30, 7], [80, 72, 9], [30, 86, 6]]} />
    </div>
  )
}

/* ───────────────────────── Slide 3 · Community ───────────────────────── */

const bars = [0.4, 0.75, 0.5, 1, 0.65, 0.85, 0.45, 0.9, 0.6, 0.35, 0.8, 0.55]

export function CommunityScene() {
  return (
    <div aria-hidden className="relative mx-auto h-[270px] w-[300px]">
      {/* live room card */}
      <m.div initial={{ opacity: 0, y: 16, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className={cn(glass, 'absolute top-[62px] left-1/2 w-[208px] -translate-x-1/2 p-3.5')}>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 rounded-full bg-red-soft px-2 py-0.5 text-[10px] font-bold tracking-wider text-red">
            <m.span className="size-1.5 rounded-full bg-red" animate={{ opacity: [1, 0.25, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />LIVE</span>
          <span className="flex items-center gap-1 text-[10.5px] text-ink-3"><Users className="size-3" />312</span>
        </div>
        <p className="mt-2 font-display text-[13px] font-bold text-ink">Morning FX desk</p>
        <div className="mt-3 flex items-center gap-2">
          <div className="relative">
            <m.span className="absolute inset-[-4px] rounded-full border-2 border-gold" animate={{ scale: [1, 1.25], opacity: [0.8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />
            <span className="relative grid size-10 place-items-center rounded-full bg-gradient-to-br from-gold to-gold-deep font-display text-[12px] font-bold text-on-gold">CE</span>
            <span className="absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full border-2 border-surface bg-gold"><Mic className="size-2.5 text-on-gold" /></span>
          </div>
          <div className="flex h-8 flex-1 items-center gap-[3px]">
            {bars.map((h, k) => (
              <m.span key={k} className="w-[4px] flex-1 origin-center rounded-full bg-gold" style={{ height: '100%' }}
                animate={{ scaleY: [h * 0.35, h, h * 0.5, h * 0.9, h * 0.35] }} transition={{ duration: 1.6, delay: k * 0.08, repeat: Infinity, ease: 'easeInOut' }} />
            ))}
          </div>
        </div>
        <div className="mt-3 flex -space-x-2">
          {['bg-blue-soft text-blue', 'bg-green-soft text-green', 'bg-amber-soft text-amber', 'bg-surface-3 text-ink-2'].map((c, k) => (
            <span key={c} className={cn('grid size-7 place-items-center rounded-full border-2 border-surface font-display text-[9px] font-bold', c)}>{['ZO', 'IK', 'FA', '+9'][k]}</span>
          ))}
        </div>
      </m.div>

      <Float className="top-[4px] left-[-2px]" delay={0.3}>
        <div className={cn(glass, 'max-w-[150px] rounded-bl-md px-3 py-2 text-[11px] leading-snug text-ink-2')}>
          <span className="font-semibold text-ink">Zainab</span> · GBP/NGN looking strong this week
        </div>
      </Float>
      <Float className="top-[14px] right-[-2px]" delay={0.9} y={5}>
        <div className={cn(glass, 'flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-green')}><TrendingUp className="size-3.5" />Signal +2.4%</div>
      </Float>
      <Float className="bottom-[6px] left-[4px]" delay={1.4}>
        <div className={cn(glass, 'rounded-br-md px-3 py-2 text-[11px] leading-snug text-ink-2')}>
          <span className="font-semibold text-ink">4,281</span> traders learning together
        </div>
      </Float>

      {/* hearts drifting up */}
      {[0, 1, 2, 3].map((k) => (
        <m.span key={k} className="absolute right-[30px] bottom-[20px] text-red" initial={{ opacity: 0, y: 0, x: 0, scale: 0.6 }}
          animate={{ opacity: [0, 1, 0], y: -120, x: [0, k % 2 ? 12 : -12, 0], scale: [0.6, 1, 0.8] }} transition={{ duration: 3, delay: k * 0.8, repeat: Infinity, ease: 'easeOut' }}>
          <Heart className={cn('fill-current', k % 2 ? 'size-4' : 'size-3')} />
        </m.span>
      ))}
      <Sparkles points={[[10, 48, 8], [90, 52, 7], [64, 8, 6], [40, 92, 8]]} />
    </div>
  )
}

/* ───────────────────────── Backdrops ───────────────────────── */

/** Slow drifting colour glows behind a whole screen. `tone` tints the second glow per slide. */
export function Aurora({ tone = 'gold', className }: { tone?: 'gold' | 'blue' | 'green'; className?: string }) {
  const second = tone === 'blue' ? 'bg-blue/25' : tone === 'green' ? 'bg-green/20' : 'bg-gold/20'
  return (
    <div aria-hidden className={cn('pointer-events-none fixed inset-0 -z-10 overflow-hidden', className)}>
      <m.div className="absolute -top-[18%] -left-[25%] size-[70vmax] rounded-full bg-gold/20 blur-[90px]"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />
      <m.div key={tone} className={cn('absolute -right-[30%] -bottom-[20%] size-[65vmax] rounded-full blur-[100px] transition-colors duration-700', second)}
        initial={{ opacity: 0 }} animate={{ opacity: 1, x: [0, -40, 0], y: [0, -25, 0] }} transition={{ opacity: { duration: 0.8 }, x: { duration: 18, repeat: Infinity, ease: 'easeInOut' }, y: { duration: 18, repeat: Infinity, ease: 'easeInOut' } }} />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,var(--color-bg)_85%)]" />
    </div>
  )
}

/** Currency coins that bob gently around a hero headline. Positions are % of the parent. */
export function FloatingCoins({ coins, className }: { coins: { l: string; x: number; y: number; s: number; d: number }[]; className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      {coins.map((c, i) => (
        <m.div key={i} className="absolute" style={{ left: `${c.x}%`, top: `${c.y}%` }}
          initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1, y: [0, -14, 0], rotate: [-8, 8, -8] }}
          transition={{ opacity: { delay: 0.4 + i * 0.12 }, scale: { delay: 0.4 + i * 0.12, type: 'spring', stiffness: 200, damping: 14 }, y: { duration: 5 + (i % 3), delay: c.d, repeat: Infinity, ease: 'easeInOut' }, rotate: { duration: 7 + (i % 2) * 2, delay: c.d, repeat: Infinity, ease: 'easeInOut' } }}>
          <span className="grid place-items-center rounded-full bg-gradient-to-br from-gold to-gold-deep font-display font-extrabold text-on-gold shadow-[0_14px_30px_-10px_rgb(213_173_98/0.6)] ring-4 ring-gold/15"
            style={{ width: c.s, height: c.s, fontSize: c.s * 0.42 }}>{c.l}</span>
        </m.div>
      ))}
    </div>
  )
}

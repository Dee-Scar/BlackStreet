/**
 * Motion / effects layer — 21st.dev & Magic-UI style primitives, implemented locally
 * so they tree-shake and stay tiny: Reveal, Stagger, NumberTicker, SpotlightCard,
 * Magnetic, ShineButton, BorderBeam, GridBackdrop, SplitHeadline (GSAP), Marquee.
 * Everything respects prefers-reduced-motion.
 */
import { useEffect, useRef, useState, type ReactNode, type CSSProperties, type MouseEvent } from 'react'
import { m, useInView, useMotionValue, useSpring, useTransform, animate, useReducedMotion, type Variants } from 'motion/react'
import { cn } from '@/lib/utils'
import { useApp } from '@/store/app'

const EASE = [0.16, 1, 0.3, 1] as const

export const useMotionOK = () => {
  const r = useReducedMotion()
  const pref = useApp((s) => s.reduceMotion)
  return !r && !pref
}

/* Fade-up on scroll into view */
export function Reveal({ children, delay = 0, y = 16, className, as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'section' | 'li' }) {
  const ok = useMotionOK()
  const C = m[as]
  if (!ok) return <C className={className}>{children}</C>
  return (
    <C className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.6, delay, ease: EASE }}>
      {children}
    </C>
  )
}

/* Staggered children */
const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } }
const item: Variants = { hidden: { opacity: 0, y: 14, filter: 'blur(4px)' }, show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.55, ease: EASE } } }

export function Stagger({ children, className, once = true }: { children: ReactNode; className?: string; once?: boolean }) {
  const ok = useMotionOK()
  if (!ok) return <div className={className}>{children}</div>
  return (
    <m.div className={className} variants={container} initial="hidden" whileInView="show" viewport={{ once, margin: '-30px' }}>
      {children}
    </m.div>
  )
}
export function Item({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <m.div className={className} style={style} variants={item}>{children}</m.div>
}

/* Animated number (count-up) */
export function NumberTicker({ value, format = (n: number) => Math.round(n).toLocaleString(), className, duration = 1.2 }: { value: number; format?: (n: number) => string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const ok = useMotionOK()
  const prev = useRef(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!ok || !inView) { el.textContent = format(value); return }
    const ctrl = animate(prev.current, value, { duration, ease: EASE, onUpdate: (v) => { el.textContent = format(v) } })
    prev.current = value
    return () => ctrl.stop()
  }, [value, inView, ok]) // eslint-disable-line
  return <span ref={ref} className={cn('num', className)}>{format(ok ? 0 : value)}</span>
}

/* Card with mouse-follow spotlight + subtle lift */
export function Spotlight({ children, className, color = '#d5ad6222', lift = true, onClick, as = 'div' }: { children: ReactNode; className?: string; color?: string; lift?: boolean; onClick?: () => void; as?: 'div' | 'button' }) {
  const x = useMotionValue(-300)
  const y = useMotionValue(-300)
  const bg = useTransform([x, y], ([a, b]) => `radial-gradient(380px circle at ${a}px ${b}px, ${color}, transparent 65%)`)
  const C = as === 'button' ? m.button : m.div
  const move = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const z = zoomOf()
    x.set((e.clientX - r.left) / z); y.set((e.clientY - r.top) / z)
  }
  return (
    <C onMouseMove={move} onMouseLeave={() => { x.set(-300); y.set(-300) }} onClick={onClick}
      whileHover={lift ? { y: -3 } : undefined} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={cn('group/spot relative overflow-hidden text-left', className)}>
      <m.span aria-hidden className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100" style={{ background: bg }} />
      <div className="relative z-[1] h-full">{children}</div>
    </C>
  )
}

/* Page zoom set by lib/fit.ts — pointer maths must divide by it */
const zoomOf = () => Number(document.documentElement.style.zoom) || 1

/* Magnetic hover wrapper for primary CTAs */
export function Magnetic({ children, strength = 0.25, className }: { children: ReactNode; strength?: number; className?: string }) {
  const x = useSpring(0, { stiffness: 260, damping: 18 })
  const y = useSpring(0, { stiffness: 260, damping: 18 })
  const ok = useMotionOK()
  return (
    <m.div className={cn('inline-block', className)} style={{ x, y }}
      onMouseMove={(e) => {
        if (!ok) return
        const r = e.currentTarget.getBoundingClientRect()
        const z = zoomOf()
        x.set(((e.clientX - r.left - r.width / 2) / z) * strength); y.set(((e.clientY - r.top - r.height / 2) / z) * strength)
      }}
      onMouseLeave={() => { x.set(0); y.set(0) }}>
      {children}
    </m.div>
  )
}

/* Shine sweep overlay — drop inside any relative/overflow-hidden button */
export const Shine = () => (
  <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-[linear-gradient(110deg,transparent_25%,rgba(255,255,255,.45)_50%,transparent_75%)] transition-transform duration-700 ease-out group-hover:translate-x-full" />
)

/* Animated conic border */
export const BorderBeam = ({ className }: { className?: string }) => <span aria-hidden className={cn('border-beam pointer-events-none absolute inset-0 rounded-[inherit]', className)} />

/* Grid + glow backdrop for hero areas */
export function GridBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute inset-0 opacity-[0.22] [background-image:linear-gradient(var(--grid-line)_1px,transparent_1px),linear-gradient(90deg,var(--grid-line)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_30%,transparent_75%)]" />
      <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#d5ad6230,transparent)] blur-2xl" />
    </div>
  )
}

/* GSAP split-word headline (GSAP loaded on demand to keep the main bundle lean) */
export function SplitHeadline({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const ok = useMotionOK()
  const lines = text.split('\n')
  useEffect(() => {
    if (!ok || !ref.current) return
    let ctx: { revert: () => void } | undefined
    import('gsap').then(({ gsap }) => {
      if (!ref.current) return
      ctx = gsap.context(() => {
        gsap.fromTo(ref.current!.querySelectorAll('[data-w]'),
          { yPercent: 110, opacity: 0, rotate: 4 },
          { yPercent: 0, opacity: 1, rotate: 0, duration: 1, ease: 'expo.out', stagger: 0.055, delay })
      }, ref)
    })
    return () => ctx?.revert()
  }, [ok, delay])
  return (
    <h1 ref={ref} className={className} aria-label={text.replace('\n', ' ')}>
      {lines.map((l, li) => (
        <span key={li} className="block">
          {l.split(' ').map((w, wi) => (
            <span key={wi} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <span data-w className="inline-block will-change-transform" style={ok ? { opacity: 0 } : undefined}>{w}&nbsp;</span>
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}

/* GSAP ScrollTrigger reveal for a container's [data-reveal] children */
export function useScrollReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const ok = useMotionOK()
  useEffect(() => {
    if (!ok || !ref.current) return
    let ctx: { revert: () => void } | undefined
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger)
      if (!ref.current) return
      ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el, i) => {
          gsap.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', delay: (i % 3) * 0.08, scrollTrigger: { trigger: el, start: 'top 88%' } })
        })
      }, ref)
    })
    return () => ctx?.revert()
  }, [ok])
  return ref
}

/* Infinite marquee */
export function Marquee({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('group relative flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]', className)}>
      <div className="flex shrink-0 animate-marquee gap-10 pr-10 group-hover:[animation-play-state:paused]">{children}{children}</div>
    </div>
  )
}

/* Typewriter-ish rotating word */
export function RotatingWords({ words, className }: { words: string[]; className?: string }) {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((v) => (v + 1) % words.length), 2600); return () => clearInterval(t) }, [words.length])
  return (
    <span className={cn('relative inline-grid', className)}>
      {words.map((w, k) => (
        <m.span key={w} aria-hidden={k !== i} className="col-start-1 row-start-1 whitespace-nowrap" style={{ opacity: k === i ? 1 : 0 }} initial={false} animate={{ opacity: k === i ? 1 : 0, y: k === i ? 0 : 10, filter: k === i ? 'blur(0px)' : 'blur(6px)' }} transition={{ duration: 0.5, ease: EASE }}>{w}</m.span>
      ))}
    </span>
  )
}

/* Page transition wrapper */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  const ok = useMotionOK()
  if (!ok) return <div className={className}>{children}</div>
  return (
    <m.div className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.4, ease: EASE }}>
      {children}
    </m.div>
  )
}

/* Pulsing live dot */
export const LiveDot = ({ className }: { className?: string }) => (
  <span className={cn('relative inline-flex size-2', className)}>
    <span className="absolute inset-0 animate-ping rounded-full bg-red opacity-70" />
    <span className="relative size-2 rounded-full bg-red" />
  </span>
)

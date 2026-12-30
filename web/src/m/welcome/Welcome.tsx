import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { CircleCheck, ArrowRight } from 'lucide-react'
import { EscrowScene, AgentsScene, CommunityScene, Aurora, Sparkles } from '@/components/welcomeArt'
import { BMark } from '@/components/brand'
import { MBrand } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { cn } from '@/lib/utils'

const slides: { Scene: () => React.JSX.Element; tone: 'gold' | 'blue' | 'green'; title: [string, string]; sub: string; points: string[] }[] = [
  { Scene: EscrowScene, tone: 'green', title: ['Trade with people,', 'not with risk'], sub: 'Escrow holds every naira until both sides are satisfied.', points: ['Funds locked the moment an order opens', 'Release only on confirmed payment', 'Disputes reviewed by real moderators'] },
  { Scene: AgentsScene, tone: 'blue', title: ['Verified agents in', 'every corridor'], sub: 'Hand the hard part to vetted payment agents.', points: ['Rated, bonded and KYC-verified', 'Local payout rails in 14 countries', 'Track every request end to end'] },
  { Scene: CommunityScene, tone: 'gold', title: ['Learn, earn and', 'grow together'], sub: 'Communities, live rooms and signals from traders who deliver.', points: ['Free and paid private groups', 'Live audio rooms with experts', 'Market intel built into your feed'] },
]

const AUTO_MS = 4500

/** M25.1 Splash → M25.2–4 onboarding carousel */
export default function Welcome() {
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('bs-splash'))
  useEffect(() => {
    if (!splash) return
    const t = setTimeout(() => { sessionStorage.setItem('bs-splash', '1'); setSplash(false) }, 1900)
    return () => clearTimeout(t)
  }, [splash])

  return (
    <AnimatePresence mode="wait">
      {splash ? <Splash key="s" /> : <Carousel key="c" />}
    </AnimatePresence>
  )
}

function Splash() {
  return (
    <m.div exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-hidden">
      <Aurora />
      <div aria-hidden className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        {[0, 1, 2].map((k) => (
          <m.span key={k} className="absolute top-1/2 left-1/2 size-[90px] -translate-x-1/2 -translate-y-1/2 rounded-[26px] border border-gold/50"
            initial={{ scale: 1, opacity: 0 }} animate={{ scale: 3.2, opacity: [0, 0.6, 0] }} transition={{ duration: 2.4, delay: 0.3 + k * 0.5, repeat: Infinity, ease: 'easeOut' }} />
        ))}
      </div>
      <Sparkles points={[[22, 30, 10], [76, 26, 8], [16, 64, 7], [82, 60, 11], [50, 18, 6], [60, 76, 8]]} />
      <m.div initial={{ scale: 0.6, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
        <BMark size={76} className="rounded-[20px]" />
      </m.div>
      <m.p initial={{ opacity: 0, letterSpacing: '0.3em' }} animate={{ opacity: 1, letterSpacing: '0.14em' }} transition={{ delay: 0.25, duration: 0.7 }}
        className="mt-6 font-display text-[26px] font-extrabold text-ink">BLACKSTREET</m.p>
      <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }} className="mt-1.5 text-[11px] font-semibold tracking-[0.2em] text-gold">ESCROW · P2P · COMMUNITY</m.p>
      <div className="absolute inset-x-0 bottom-[max(40px,env(safe-area-inset-bottom))] flex flex-col items-center gap-4">
        <div className="h-[3px] w-[120px] overflow-hidden rounded-full bg-surface-3">
          <m.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.8, ease: 'easeInOut' }} />
        </div>
        <p className="text-xs text-ink-3">Secured by multi-party escrow</p>
      </div>
    </m.div>
  )
}

function Carousel() {
  const nav = useNavigate()
  const [[i, dir], setI] = useState<[number, number]>([0, 0])
  const go = (n: number) => { if (n >= 0 && n < slides.length) setI([n, n > i ? 1 : -1]) }
  const [held, setHeld] = useState(false)
  // Auto-advance every few seconds (loops); restarts whenever the slide changes, pauses while dragging.
  useEffect(() => {
    if (held) return
    const t = setTimeout(() => setI([(i + 1) % slides.length, 1]), AUTO_MS)
    return () => clearTimeout(t)
  }, [i, held])
  const s = slides[i]!
  const last = i === slides.length - 1

  return (
    <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative isolate mx-auto flex h-dvh max-w-[480px] flex-col overflow-hidden px-8 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <Aurora tone={s.tone} />
      <div className="-mx-3 flex h-[52px] items-center justify-between">
        <MBrand />
        {i > 0 && <button type="button" onClick={() => nav('/signup')} className="px-1 text-sm text-ink-3 active:text-ink">Skip</button>}
      </div>

      <m.div className="flex min-h-0 flex-1 touch-pan-y flex-col" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
        onDragStart={() => setHeld(true)}
        onDragEnd={(_, info) => { setHeld(false); if (info.offset.x < -60) go(i + 1); else if (info.offset.x > 60) go(i - 1) }}>
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <m.div key={i} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex min-h-0 flex-1 flex-col">
            {/* The scene is drawn at 270px and shrinks to whatever height is left, so both buttons always fit */}
            <div className="relative mt-[2dvh] max-h-[270px] min-h-[96px] flex-1 [container-type:size]">
              <div className="absolute inset-x-0 top-0 origin-top [@container_(min-height:225px)_and_(max-height:249.98px)]:scale-[0.9] [@container_(min-height:200px)_and_(max-height:224.98px)]:scale-[0.8] [@container_(min-height:175px)_and_(max-height:199.98px)]:scale-[0.7] [@container_(min-height:150px)_and_(max-height:174.98px)]:scale-[0.6] [@container_(min-height:125px)_and_(max-height:149.98px)]:scale-[0.5] [@container(max-height:124.98px)]:scale-[0.42]"><s.Scene /></div>
            </div>
            <h1 className="mt-[2.5dvh] shrink-0 text-center font-display text-[25px] font-extrabold leading-[1.2] tracking-[-0.03em]">{s.title[0]}<br />{s.title[1]}</h1>
            <p className="mx-auto mt-2.5 max-w-[310px] shrink-0 text-center text-[14.5px] leading-relaxed text-ink-3">{s.sub}</p>
            <ul className="mt-5 shrink-0 space-y-2.5 [@media(max-height:760px)]:mt-3.5 [@media(max-height:760px)]:space-y-2">
              {s.points.map((p, k) => (
                <m.li key={p} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + k * 0.07 }} className="flex items-center gap-2.5 text-[13.5px] text-ink-2">
                  <CircleCheck className="size-4 shrink-0 text-gold" strokeWidth={1.8} />{p}
                </m.li>
              ))}
            </ul>
          </m.div>
        </AnimatePresence>
      </m.div>

      <div className="mt-6 flex shrink-0 justify-center gap-1.5 [@media(max-height:760px)]:mt-4" role="tablist">
        {slides.map((_, k) => (
          <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} onClick={() => go(k)}
            className={cn('relative h-1.5 overflow-hidden rounded-full bg-surface-3 transition-all duration-300', k === i ? 'w-[22px]' : 'w-1.5')}>
            {k === i && <m.span key={i} className="absolute inset-y-0 left-0 rounded-full bg-gold" initial={{ width: '30%' }} animate={{ width: held ? '30%' : '100%' }} transition={{ duration: held ? 0.2 : AUTO_MS / 1000, ease: 'linear' }} />}
          </button>
        ))}
      </div>
      <div className="mt-5 flex shrink-0 flex-col gap-2.5 [&>button]:flex-none [@media(max-height:760px)]:mt-4">
        <button type="button" onClick={() => (last ? nav('/signup') : go(i + 1))} className={mBtn.gold}>
          <ArrowRight className="size-[18px]" />{i === 0 ? 'Get started' : last ? 'Create account' : 'Next'}
        </button>
        <button type="button" onClick={() => nav('/login')} className={mBtn.ghost + ' bg-transparent'}>I already have an account</button>
      </div>
    </m.div>
  )
}

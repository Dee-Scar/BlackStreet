import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ShieldCheck, Users, Radio, Check, Plus, ArrowRight } from 'lucide-react'
import { MBottomAction } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { AuthScreen, AuthHead } from '@/m/auth/shared'
import { useApp } from '@/store/app'
import { cn } from '@/lib/utils'

const focuses = [
  { id: 'p2p', icon: ShieldCheck, tone: 'text-green bg-green/12 border-green', title: 'Trade crypto with escrow', body: 'Buy and sell USDT, BTC and more with verified users.' },
  { id: 'agents', icon: Users, tone: 'text-blue bg-blue/12 border-blue', title: 'Fund my trading wallet', body: 'Hire a verified agent for Exness, Deriv, JustMarkets or Alipay.' },
  { id: 'learn', icon: Radio, tone: 'text-gold bg-gold/12 border-gold', title: 'Learn from trading desks', body: 'Free and paid communities, live rooms and signals.' },
]
const extrasAll = [{ id: 'fx', label: 'FX corridors' }, { id: 'crypto', label: 'Crypto markets' }, { id: 'merchant', label: 'Merchant tools' }]

/** Onboarding · step 1 — what brings you here (mobile) */
export default function ChooseFocus() {
  const user = useApp((s) => s.user)
  const setFocus = useApp((s) => s.setFocus)
  const nav = useNavigate()
  const [sel, setSel] = useState<string>(user.focus[0] ?? 'p2p')
  const [extras, setExtras] = useState<string[]>(user.extras)

  return (
    <AuthScreen>
      <AuthHead back title="What brings you to BlackStreet?" sub="We’ll set up your home screen around it. Change it any time." />
      <Progress step={1} />
      <div className="mt-5 space-y-3">
        {focuses.map((f, k) => {
          const on = sel === f.id
          const [txt, bg, border] = f.tone.split(' ')
          return (
            <m.button key={f.id} type="button" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.06 }} whileTap={{ scale: 0.985 }}
              onClick={() => setSel(f.id)}
              className={cn('flex w-full items-start gap-3.5 rounded-[16px] border bg-surface p-4 text-left transition-colors', on ? border : 'border-line')}>
              <span className={cn('grid size-11 shrink-0 place-items-center rounded-[12px]', txt, bg)}><f.icon className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[15.5px] font-semibold">{f.title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">{f.body}</span>
              </span>
              <span className={cn('mt-1 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] transition-colors', on ? 'border-gold bg-gold text-on-gold' : 'border-line-strong')}>
                {on && <Check className="size-3" strokeWidth={3} />}
              </span>
            </m.button>
          )
        })}
      </div>
      <p className="mt-6 text-[13px] text-ink-2">Also show me</p>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {extrasAll.map((e) => {
          const on = extras.includes(e.id)
          return (
            <button key={e.id} type="button" onClick={() => setExtras((x) => (on ? x.filter((v) => v !== e.id) : [...x, e.id]))}
              className={cn('inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors', on ? 'border-gold bg-gold/10 text-gold' : 'border-line-strong text-ink-2')}>
              {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}{e.label}
            </button>
          )
        })}
      </div>
      <MBottomAction>
        <button type="button" className={mBtn.gold} onClick={() => { setFocus([sel], extras); nav('/onboarding/setup') }}>
          <ArrowRight className="size-[18px]" />Continue
        </button>
      </MBottomAction>
    </AuthScreen>
  )
}

export function Progress({ step }: { step: 1 | 2 }) {
  return (
    <div className="mt-4 flex items-center gap-2">
      {[1, 2].map((k) => (
        <span key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-3">
          <m.span className="block h-full rounded-full bg-gold" initial={{ width: k < step ? '100%' : 0 }} animate={{ width: k <= step ? '100%' : 0 }} transition={{ duration: 0.6 }} />
        </span>
      ))}
      <span className="ml-1 text-xs text-ink-3">Step {step} of 2</span>
    </div>
  )
}

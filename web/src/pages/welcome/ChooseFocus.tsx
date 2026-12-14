import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ShieldCheck, Users, Radio, Check, Plus, CreditCard, SlidersHorizontal, ArrowLeft, ArrowRight } from 'lucide-react'
import { OnboardingNav } from './PublicChrome'
import { Button, IconBox, Radio as RadioDot, Tag } from '@/components/ui'
import { SplitHeadline, Shine, Stagger, Item } from '@/components/fx'
import { useApp } from '@/store/app'
import { cn } from '@/lib/utils'

const focuses = [
  { id: 'p2p', icon: ShieldCheck, tone: 'green' as const, title: 'Trade crypto with escrow', body: 'Buy and sell USDT, BTC and more with other verified users. Funds stay reserved until both sides confirm.', tags: ['P2P marketplace', 'Escrow orders', 'Dispute support'] },
  { id: 'agents', icon: Users, tone: 'blue' as const, title: 'Fund my trading wallet', body: 'Hire a verified agent to top up or cash out Exness, Deriv, JustMarkets or Alipay. You settle directly.', tags: ['Agent directory', 'Funding requests', 'Fees upfront'] },
  { id: 'learn', icon: Radio, tone: 'gold' as const, title: 'Learn from trading desks', body: 'Join free and paid communities, sit in on live rooms and follow the desks that publish real numbers.', tags: ['Communities', 'Live rooms', 'Market signals'] },
]
const extrasAll = [{ id: 'fx', label: 'FX corridors' }, { id: 'crypto', label: 'Crypto markets' }, { id: 'merchant', label: 'Merchant tools' }]

export default function ChooseFocus() {
  const user = useApp((s) => s.user)
  const setFocus = useApp((s) => s.setFocus)
  const [sel, setSel] = useState<string>(user.focus[0] ?? 'p2p')
  const [extras, setExtras] = useState<string[]>(user.extras)
  const nav = useNavigate()
  const tint = { green: 'border-green shadow-[0_0_0_1px_#24c78a55,0_20px_60px_-20px_#24c78a40]', blue: 'border-blue shadow-[0_0_0_1px_#4a8cff55,0_20px_60px_-20px_#4a8cff40]', gold: 'border-gold shadow-[0_0_0_1px_#d5ad6255,0_20px_60px_-20px_#d5ad6240]' }

  return (
    <div className="min-h-screen">
      <OnboardingNav step={1} label="Tell us what you need" progress={50} />
      <main className="mx-auto max-w-[1180px] px-6 pt-14 pb-16 text-center">
        <SplitHeadline text="What brings you to BlackStreet?" className="font-display text-[40px] font-extrabold tracking-[-0.04em]" />
        <p className="mt-2 text-ink-2">We’ll put the right things on your dashboard. You can change this any time in settings.</p>

        <Stagger className="mt-10 grid grid-cols-3 gap-4 text-left">
          {focuses.map((f) => {
            const on = sel === f.id
            return (
              <Item key={f.id}>
                <m.button whileHover={{ y: -4 }} whileTap={{ scale: 0.99 }} onClick={() => setSel(f.id)}
                  className={cn('card h-full w-full p-6 text-left transition-[border,box-shadow] duration-300', on ? tint[f.tone] : 'hover:border-line-strong')}>
                  <div className="flex items-start justify-between">
                    <IconBox icon={f.icon} tone={f.tone} size={44} />
                    <RadioDot on={on} />
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold">{f.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-2">{f.body}</p>
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">{f.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
                </m.button>
              </Item>
            )
          })}
        </Stagger>

        <div className="mt-8 flex items-center justify-center gap-3 text-sm text-ink-3">
          Also show me:
          {extrasAll.map((e) => {
            const on = extras.includes(e.id)
            return (
              <button key={e.id} onClick={() => setExtras((x) => (on ? x.filter((v) => v !== e.id) : [...x, e.id]))}
                className={cn('inline-flex h-[30px] items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors', on ? 'border-gold bg-gold-soft text-gold' : 'border-line-strong text-ink-2 hover:text-ink')}>
                {on ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}{e.label}
              </button>
            )
          })}
        </div>
        <div className="mt-6 flex justify-center gap-3">
          {[[CreditCard, 'No card required'], [ShieldCheck, 'Verify identity when you’re ready'], [SlidersHorizontal, 'Change your focus any time']].map(([I, t]) => {
            const Ic = I as typeof CreditCard
            return <span key={t as string} className="inline-flex h-10 items-center gap-2.5 rounded-[10px] border border-line px-4 text-sm text-ink-2"><Ic className="size-4 text-gold" />{t as string}</span>
          })}
        </div>

        <div className="mt-24 flex justify-center gap-3">
          <Button variant="outline" size="lg" icon={ArrowLeft} onClick={() => nav(-1)}>Back</Button>
          <Button size="lg" icon={ArrowRight} className="group px-8" onClick={() => { setFocus([sel], extras); nav('/onboarding/setup') }}>Continue to setup<Shine /></Button>
        </div>
        <p className="mt-5 text-xs text-ink-3">You can switch focus any time — nothing here locks you in.</p>
      </main>
    </div>
  )
}

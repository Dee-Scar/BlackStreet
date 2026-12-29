import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { toast } from 'sonner'
import { Check, CheckCircle2, IdCard, Landmark, Wallet, ArrowRight, Plus, FlaskConical, ShieldCheck, ArrowUpFromLine, Users, Store, Radio } from 'lucide-react'
import { OnboardingNav } from './PublicChrome'
import { Badge, Button, IconBox, Modal, Field, Select } from '@/components/ui'
import { SplitHeadline, Stagger, Item, Spotlight, Shine, Magnetic, NumberTicker } from '@/components/fx'
import { useApp } from '@/store/app'
import { cn, ngn } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { LiveAddBank } from '@/components/live/AddBank'

export default function SetupAccount() {
  const user = useApp((s) => s.user)
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const addBank = useApp((s) => s.addBank)
  const setOnboarded = useApp((s) => s.setOnboarded)
  const nav = useNavigate()
  const [bankOpen, setBankOpen] = useState(false)
  const [bank, setBank] = useState('GTBank')
  const [acct, setAcct] = useState('')

  const steps = [
    { id: 'email', icon: Check, title: 'Confirm your email', sub: `${user.email} — done 2 minutes ago`, done: true },
    { id: 'kyc', icon: IdCard, title: 'Verify your identity', sub: 'Tier 2 unlocks ₦5m daily P2P and withdrawals', done: user.kyc === 'approved', cta: user.kyc === 'review' ? 'In review' : 'Start verification', go: () => nav('/verification') },
    { id: 'payout', icon: Landmark, title: 'Add a payout account', sub: 'Where naira lands when you withdraw or sell', done: !!prefs.setup_payout, cta: 'Add account', go: () => setBankOpen(true) },
    { id: 'fund', icon: Wallet, title: 'Fund your wallet', sub: 'Simulated deposit — nothing real moves in this prototype', done: !!prefs.setup_fund, cta: 'Add funds', go: () => { setPref('setup_fund', true); nav('/wallet/deposit') } },
  ]
  const done = steps.filter((s) => s.done).length
  const firstOpen = steps.find((s) => !s.done)?.id

  return (
    <div className="min-h-screen">
      <OnboardingNav step={2} label="Finish setting up" progress={100} />
      <main className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)_400px] gap-7 px-6 pt-10 pb-14">
        <div>
          <SplitHeadline text={`You're in, ${user.first}.`} className="font-display text-[40px] font-extrabold tracking-[-0.04em]" />
          <p className="mt-1 text-ink-2">Four short steps and your wallet, P2P limits and agent requests are all unlocked.</p>

          <div className="card mt-6 px-5 py-4">
            <div className="flex justify-between text-sm"><span className="font-medium">Setup progress</span><span className="font-semibold text-gold">{done} of 4 complete</span></div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3">
              <m.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${(done / 4) * 100}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
            </div>
          </div>

          <Stagger className="mt-5 space-y-3">
            {steps.map((s) => {
              const active = s.id === firstOpen
              return (
                <Item key={s.id}>
                  <div className={cn('card flex items-center gap-4 px-5 py-4 transition-colors', active && 'border-gold/80 bg-gold/[0.05]')}>
                    <IconBox icon={s.done ? Check : s.icon} tone={s.done ? 'green' : active ? 'gold' : 'neutral'} size={38} />
                    <div className="flex-1">
                      <p className={cn('font-display font-semibold', s.done && 'text-ink-2')}>{s.title}</p>
                      <p className="text-[13px] text-ink-3">{s.sub}</p>
                    </div>
                    {s.done ? <Badge tone="green" icon={CheckCircle2}>Done</Badge>
                      : active ? <Button size="sm" icon={ArrowRight} onClick={s.go} className="group">{s.cta}<Shine /></Button>
                        : <Button size="sm" variant="outline" icon={Plus} onClick={s.go}>{s.cta}</Button>}
                  </div>
                </Item>
              )
            })}
          </Stagger>

          <p className="mt-24 text-xs font-semibold tracking-[0.14em] text-ink-3">EXPLORE WHILE YOU WAIT</p>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {[
              { icon: ShieldCheck, tone: 'green' as const, t: 'Browse P2P offers', b: 'Escrow protected', to: '/p2p' },
              { icon: Users, tone: 'blue' as const, t: 'Browse payment agents', b: 'Introduction only', to: '/agents' },
              { icon: Radio, tone: 'gold' as const, t: 'Join a community', b: 'Free and paid desks', to: '/communities' },
            ].map((x) => (
              <Spotlight key={x.t} as="button" onClick={() => { setOnboarded(); nav(x.to) }} className="card p-4">
                <IconBox icon={x.icon} tone={x.tone} size={32} />
                <p className="mt-4 font-display text-[15px] font-semibold">{x.t}</p>
                <Badge tone={x.tone} className="mt-2">{x.b}</Badge>
              </Spotlight>
            ))}
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="card gold-glow relative overflow-hidden p-5">
            <div className="flex items-center justify-between text-[13px] text-ink-2">Your wallet, once you’re set up <Badge icon={FlaskConical}>Simulated</Badge></div>
            <p className="mt-4 font-display text-4xl font-bold"><span className="text-ink-3">₦ </span><NumberTicker value={0} format={(n) => n.toFixed(2)} /></p>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[['Available', 'text-green'], ['Reserved', 'text-gold'], ['Pending', 'text-amber']].map(([l, c]) => (
                <div key={l} className="rounded-[10px] bg-surface-2/80 px-3 py-2.5"><p className="text-[11px] text-ink-3">{l}</p><p className={cn('font-display text-sm font-semibold', c)}>{ngn(0)}</p></div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <p className="font-display text-[17px] font-semibold">What Tier 2 unlocks</p>
            <ul className="mt-4 space-y-3 text-sm text-ink-2">
              <li className="flex gap-2.5"><ShieldCheck className="size-4 text-green" />₦5,000,000 daily P2P limit</li>
              <li className="flex gap-2.5"><ArrowUpFromLine className="size-4 text-green" />₦2,000,000 daily withdrawals</li>
              <li className="flex gap-2.5"><Users className="size-4 text-blue" />Unlimited agent requests</li>
              <li className="flex gap-2.5"><Store className="size-4 text-gold" />List your own P2P offers</li>
            </ul>
          </div>
          <div className="mt-auto">
            <Magnetic className="w-full" strength={0.12}>
              <Button block size="lg" icon={ArrowRight} className="group h-[46px]" onClick={() => { setOnboarded(); nav('/home') }}>Go to my dashboard<Shine /></Button>
            </Magnetic>
            <p className="mt-3 text-center text-xs text-ink-3">You can finish these steps later from Settings.</p>
          </div>
        </aside>
      </main>

      <Modal open={bankOpen} onClose={() => setBankOpen(false)} width={460}>
        {LIVE ? (<><h2 className="font-display text-2xl font-bold">Add a payout account</h2><LiveAddBank className="mt-6" onCancel={() => setBankOpen(false)} onDone={() => { setPref('setup_payout', true); setBankOpen(false) }} /></>) : (<>
        <IconBox icon={Landmark} size={44} />
        <h2 className="mt-4 font-display text-2xl font-bold">Add a payout account</h2>
        <p className="mt-1 text-sm text-ink-2">It must be in your own name — {user.name}.</p>
        <div className="mt-6 space-y-4">
          <Select label="Bank" value={bank} onChange={setBank} options={['GTBank', 'Access Bank', 'Zenith Bank', 'First Bank', 'Kuda Bank', 'Opay']} />
          <Field label="Account number" placeholder="10-digit NUBAN" inputMode="numeric" maxLength={10} value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, ''))} valid={acct.length === 10} hint={acct.length === 10 ? `Name matched: ${user.name.toUpperCase()}` : 'We’ll check the name matches your profile.'} />
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => setBankOpen(false)}>Cancel</Button>
          <Button disabled={acct.length !== 10} icon={Check} onClick={() => { addBank(bank, acct.slice(-4)); setPref('setup_payout', true); setBankOpen(false); toast.success('Payout account added', { description: `${bank} ••••${acct.slice(-4)}` }) }}>Save account</Button>
        </div>
      </>)}
      </Modal>
    </div>
  )
}

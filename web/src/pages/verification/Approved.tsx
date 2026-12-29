import { useEffect } from 'react'
import { m } from 'motion/react'
import { ShieldCheck, Search, Wallet, ArrowLeftRight, Briefcase, ArrowRight, Gauge } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, IconBox, Notice, Panel, Timeline, Verified } from '@/components/ui'
import { Reveal } from '@/components/fx'
import { VHeader, Stat } from './shared'
import { CHECKS } from './UnderReview'
import { useNavigate } from 'react-router-dom'
import { LIVE } from '@/lib/env'

function Confetti() {
  const bits = Array.from({ length: 28 })
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {bits.map((_, i) => (
        <m.span key={i} className="absolute top-0 h-2.5 w-1.5 rounded-sm" style={{ left: `${(i * 37) % 100}%`, background: ['#d5ad62', '#24c78a', '#f3d9a4', '#4a8cff'][i % 4] }}
          initial={{ y: -20, opacity: 1, rotate: 0 }} animate={{ y: 260, opacity: 0, rotate: 360 + i * 20 }} transition={{ duration: 1.6 + (i % 5) * 0.2, delay: (i % 7) * 0.05, ease: 'easeOut' }} />
      ))}
    </div>
  )
}

export default function Approved() {
  useTitle('Verification', 'Tier 2 · Verified')
  const user = useApp((s) => s.user)
  const approve = useApp((s) => s.approveKyc)
  const navTo = useNavigate()
  useEffect(() => { if (LIVE) { if (user.kyc !== 'approved') navTo('/verification', { replace: true }); return } if (user.kyc !== 'approved') approve() }, []) // eslint-disable-line

  return (
    <div>
      <VHeader title="You're verified" sub="Tier 2 is active. Your limits are raised and FX and crypto are unlocked." />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Reveal>
            <section className="card relative overflow-hidden border-green/70 bg-[radial-gradient(100%_120%_at_0%_0%,#24c78a14,transparent_60%),var(--color-surface)] p-6">
              <Confetti />
              <div className="relative flex gap-4">
                <m.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}><IconBox icon={ShieldCheck} tone="green" size={48} /></m.span>
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h3 className="font-display text-2xl font-bold">Verification approved</h3><Verified /></div>
                  <p className="mt-1 text-sm text-ink-2">Approved a few minutes after you submitted. Your verified badge is now visible to counterparties.</p>
                </div>
              </div>
              <div className="relative mt-5 grid grid-cols-3 gap-3">
                <Stat label="Level" value="Tier 2 · Verified" tone="text-green" />
                <Stat label="Daily limit" value="₦5,000,000" />
                <Stat label="Single trade cap" value="₦2,000,000" />
              </div>
            </section>
          </Reveal>
          <Panel title="All checks passed" sub="All four complete" action={<span className="flex items-center gap-1.5 font-mono text-xs text-green"><span className="size-1.5 rounded-full bg-green" />passed</span>}>
            <Timeline items={CHECKS.map(([t, b], i) => ({ title: t, body: i === 3 ? 'No sanctions, PEP or adverse media matches found.' : b, state: 'done', time: 'Done' }))} />
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="What's unlocked" bodyClass="space-y-4">
            {[[Search, 'Full P2P trading', 'Buy and sell up to ₦2,000,000 per order'], [Wallet, 'Deposits and withdrawals', 'Up to ₦5,000,000 a day across all methods'], [ArrowLeftRight, 'FX and crypto markets', 'Live rates, swaps and the BlackStreet FX desk']].map(([I, t, b]) => (
              <div key={t as string} className="flex gap-3"><IconBox icon={I as typeof Search} tone="neutral" size={32} /><div><p className="text-sm font-semibold">{t as string}</p><p className="text-xs text-ink-3">{b as string}</p></div></div>
            ))}
          </Panel>
          <Notice tone="gold" icon={Briefcase} title="Running a business?">Tier 3 raises your ceiling to ₦50,000,000 and unlocks agent and merchant tools. You’ll need CAC registration.</Notice>
          <Button block size="lg" icon={ArrowRight} to="/p2p">Start trading</Button>
          <Button block variant="ghost" icon={Gauge} to="/settings/limits">View my limits</Button>
        </div>
      </div>
    </div>
  )
}

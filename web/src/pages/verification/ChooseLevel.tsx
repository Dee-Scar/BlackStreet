import { useNavigate } from 'react-router-dom'
import { Check, CheckCircle2, CircleDashed, Star, IdCard, Smartphone, Home as HomeIcon, ShieldCheck, ArrowRight } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Badge, Button, IconBox, Notice, Panel } from '@/components/ui'
import { Stagger, Item, Shine } from '@/components/fx'
import { VHeader } from './shared'
import { cn } from '@/lib/utils'

const tiers = [
  { n: 1, name: 'Basic', limit: '₦50,000', sub: '₦50,000 daily · P2P browse only', items: ['Email and phone confirmed'] },
  { n: 2, name: 'Verified', limit: '₦5,000,000', sub: '₦5,000,000 daily · full P2P, FX and crypto', items: ['Government ID', 'Selfie liveness check', 'Home address'] },
  { n: 3, name: 'Business', limit: '₦50,000,000', sub: '₦50,000,000 daily · agent and merchant tools', items: ['Everything in Tier 2', 'CAC registration', 'Proof of business address'] },
]

export default function ChooseLevel() {
  const user = useApp((s) => s.user)
  const nav = useNavigate()
  useTitle('Verification', `Tier ${user.tier} · ${user.tier >= 2 ? 'Verified' : 'Unverified'}`)
  const target = Math.min(3, user.tier + 1)

  return (
    <div>
      <VHeader title="Verify your identity" sub="Verification raises your limits and unlocks FX and crypto. Most people finish Tier 2 in under five minutes." />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <Stagger className="space-y-4">
          {tiers.map((t) => {
            const current = t.n === user.tier
            const done = t.n <= user.tier
            const next = t.n === target && !done
            return (
              <Item key={t.n}>
                <div className={cn('card p-5 transition-colors', next && 'border-gold/80 bg-gold/[0.04] shadow-[0_0_0_1px_#d5ad6230]')}>
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-lg font-semibold">Tier {t.n} · {t.name}</h3>
                    {current && <Badge icon={Check}>Current</Badge>}
                    {t.n === 2 && !done && <Badge tone="gold" icon={Star}>Gold</Badge>}
                    <span className={cn('ml-auto font-display font-semibold', next ? 'text-gold' : 'text-ink-3')}>{t.limit} daily</span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-ink-3">{t.sub}</p>
                  <ul className="mt-3 space-y-1.5">
                    {t.items.map((i) => <li key={i} className="flex items-center gap-2.5 text-sm text-ink-2">{done ? <CheckCircle2 className="size-4 text-green" /> : <CircleDashed className="size-4 text-ink-3" />}{i}</li>)}
                  </ul>
                </div>
              </Item>
            )
          })}
        </Stagger>
        <div className="space-y-4">
          <Panel title="What you’ll need" bodyClass="space-y-4">
            {[[IdCard, 'A government ID', 'NIN slip, driver’s licence, voter’s card or international passport'], [Smartphone, 'Your phone camera', 'For a short liveness check — no uploads from your gallery'], [HomeIcon, 'Your home address', 'Street, city and state as it appears on a utility bill']].map(([I, t, b]) => (
              <div key={t as string} className="flex gap-3"><IconBox icon={I as typeof IdCard} tone="neutral" size={34} /><div><p className="text-sm font-semibold">{t as string}</p><p className="text-xs text-ink-3">{b as string}</p></div></div>
            ))}
          </Panel>
          <Notice icon={ShieldCheck} title="Your documents are encrypted">Only our licensed verification partner sees them. Sellers and agents never see your ID.</Notice>
          {user.tier >= 2 ? (
            <Button block size="lg" icon={ArrowRight} to="/verification/approved">View my verification</Button>
          ) : user.kyc === 'review' ? (
            <Button block size="lg" icon={ArrowRight} to="/verification/review">Check review status</Button>
          ) : (
            <Button block size="lg" icon={ArrowRight} className="group" onClick={() => nav('/verification/details')}>Start Tier 2 verification<Shine /></Button>
          )}
          <button onClick={() => nav('/home')} className="block w-full py-2 text-center text-[15px] text-ink-2 hover:text-ink">Maybe later</button>
        </div>
      </div>
    </div>
  )
}

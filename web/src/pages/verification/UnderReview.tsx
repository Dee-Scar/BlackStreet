import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Clock, Wallet, Lock, LifeBuoy } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Badge, Button, IconBox, Notice, Panel, Timeline, type TLItem } from '@/components/ui'
import { Reveal } from '@/components/fx'
import { VHeader, Stat } from './shared'
import { fmtDate, fmtTime } from '@/lib/utils'
import { LIVE } from '@/lib/env'

export const CHECKS = [
  ['Document is genuine', 'Security features and layout match an authentic NIN slip.'],
  ['Face matches the ID', 'Liveness capture scored 98% against the document photo.'],
  ['Name matches your BVN', 'ADEOLA OKAFOR matched on all three fields.'],
  ['Watchlist screening', 'Standard sanctions and PEP screening. This is the slow one.'],
] as const

export default function UnderReview() {
  useTitle('Verification', 'Submitted · under review')
  const user = useApp((s) => s.user)
  const approve = useApp((s) => s.approveKyc)
  const nav = useNavigate()
  const [t0] = useState(() => Number(sessionStorage.getItem('bs-kyc-t') ?? (sessionStorage.setItem('bs-kyc-t', String(Date.now())), Date.now())))
  const [done, setDone] = useState(0)

  useEffect(() => {
    if (user.kyc === 'approved') { setDone(4); if (LIVE) setTimeout(() => nav('/verification/approved'), 900); return }
    if (LIVE) { setDone(2); return }
    const timers = [1200, 2600, 4000, 8500].map((ms, i) => setTimeout(() => setDone(i + 1), Math.max(300, ms - (Date.now() - t0))))
    return () => timers.forEach(clearTimeout)
  }, [t0, user.kyc])

  useEffect(() => {
    if (!LIVE && done === 4 && user.kyc !== 'approved') {
      approve()
      toast.success('Verification approved', { description: 'Tier 2 is active.' })
      setTimeout(() => nav('/verification/approved'), 1200)
    }
  }, [done]) // eslint-disable-line

  const items: TLItem[] = CHECKS.map(([t, b], i) => ({ title: t, body: b, state: i < done ? 'done' : i === done ? 'active' : 'todo', time: i < done ? `Done · ${fmtTime(t0 + (i + 1) * 60_000)}` : i === done ? 'Running' : '–' }))
  const tone = useApp.getState().user.kyc

  return (
    <div>
      <VHeader title="We're checking your documents" sub={`Most checks finish within 30 minutes. You can keep using Tier 1 features while you wait.`} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Reveal>
            <section className="card border-gold/80 p-6 shadow-[0_0_0_1px_#d5ad6230]">
              <div className="flex gap-4">
                <IconBox icon={Search} size={48} className="animate-pulse" />
                <div>
                  <div className="flex items-center gap-3"><h3 className="font-display text-2xl font-bold">Verification in progress</h3><Badge tone="amber" icon={Clock}>Under review</Badge></div>
                  <p className="mt-1 text-sm text-ink-2">Submitted {fmtDate(t0)} at {fmtTime(t0)}. We’ll email {user.email} and send an in-app alert the moment it clears.</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                <Stat label="Reference" value="KYC-2026-44810" />
                <Stat label="Typical wait" value="under 30 minutes" tone="text-gold" />
                <Stat label="Current limit" value="₦50,000 daily" />
              </div>
            </section>
          </Reveal>
          <Panel title="What we're checking" sub={`${['None', 'One', 'Two', 'Three', 'All four'][done]} of four complete`} action={<span className="flex items-center gap-1.5 font-mono text-xs text-amber"><span className="size-1.5 animate-pulse rounded-full bg-amber" />{done === 4 ? 'complete' : 'running'}</span>}>
            <Timeline items={items} />
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel title="What you can do now" bodyClass="space-y-4">
            {[[Search, 'Browse P2P offers', 'See live rates and sellers before you commit', false], [Wallet, 'Fund your wallet', 'Deposits up to ₦50,000 still work on Tier 1', false], [Lock, 'Trade on FX and crypto', 'Unlocks the moment Tier 2 clears', true]].map(([I, t, b, dim]) => (
              <div key={t as string} className={`flex gap-3 ${dim ? 'opacity-50' : ''}`}><IconBox icon={I as typeof Search} tone="neutral" size={32} /><div><p className="text-sm font-semibold">{t as string}</p><p className="text-xs text-ink-3">{b as string}</p></div></div>
            ))}
          </Panel>
          <Notice icon={Clock} title="Taking longer than 30 minutes?">Watchlist screening occasionally needs a human to look. We will email you either way within 24 hours.</Notice>
          <Button block size="lg" icon={Search} to="/p2p">Browse offers while you wait</Button>
          <button onClick={() => nav('/messages')} className="flex w-full items-center justify-center gap-2 py-2 text-[15px] text-ink-2 hover:text-ink"><LifeBuoy className="size-4" />Contact support</button>
          {tone === 'none' && <p className="text-center text-xs text-ink-3">No submission found — start from Verification.</p>}
        </div>
      </div>
    </div>
  )
}

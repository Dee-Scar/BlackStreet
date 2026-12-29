import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { User, ArrowLeftRight, Users, AtSign, CheckCircle2, ChevronRight, TriangleAlert, Loader2 } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type Txn } from '@/store/app'
import { AmountInput, Avatar, BackLink, Badge, Button, LinkMore, Notice, OptionCard, Panel, Row, Textarea, Verified } from '@/components/ui'
import { Shine } from '@/components/fx'
import { SuccessDialog } from '@/components/SuccessDialog'
import { formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { directory } from '@/data/people'
import { LIVE } from '@/lib/env'
import LiveTransfer from '@/components/live/Transfer'


export default function TransferPage() {
  return LIVE ? <LiveTransfer desktop /> : <Transfer />
}

function Transfer() {
  useTitle('Internal transfer', 'Simulated transfer · prototype only')
  const w = useApp((s) => s.wallet)
  const transfer = useApp((s) => s.transfer)
  const nav = useNavigate()
  const [type, setType] = useState<'user' | 'pots' | 'community'>('user')
  const [q, setQ] = useState('@chidi.k')
  const [amt, setAmt] = useState('120,000.00')
  const [note, setNote] = useState('Settling our share of the November FX pool.')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<Txn | null>(null)
  const match = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/^@/, '')
    return t.length >= 2 ? directory.find((d) => d.handle.slice(1).startsWith(t) || d.name.toLowerCase().includes(t)) : undefined
  }, [q])
  const n = parseAmount(amt)
  const err = n <= 0 ? 'Enter an amount' : n > w.available ? 'That’s more than your available balance' : ''
  const can = !err && (type !== 'user' || !!match)
  const who = type === 'user' ? match : type === 'pots' ? { name: 'USDT pot', handle: 'your wallet' } : { name: 'Lagos FX Traders', handle: 'community wallet' }

  return (
    <div>
      <BackLink to="/wallet">Back to wallet</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Transfer type" sub="Instant and free between BlackStreet wallets" bodyClass="space-y-3">
            <OptionCard selected={type === 'user'} onClick={() => setType('user')} icon={User} title="To a BlackStreet user" sub="Send by @handle, email or phone number" meta="Instant" />
            <OptionCard selected={type === 'pots'} onClick={() => setType('pots')} icon={ArrowLeftRight} title="Between my currency pots" sub="Move value between your NGN and USDT holdings" />
            <OptionCard selected={type === 'community'} onClick={() => setType('community')} icon={Users} title="To a community wallet" sub="Contribute to a community you belong to" />
          </Panel>
          {type === 'user' && (
            <Panel title="Recipient" action={<LinkMore onClick={() => setQ('')}>Change</LinkMore>} bodyClass="space-y-3">
              <div className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface-2 px-4 focus-within:border-gold">
                <AtSign className="size-4 text-ink-3" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by @handle or name" className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
                {q && !match && q.length >= 2 && <Loader2 className="size-4 animate-spin text-ink-3" />}
              </div>
              <AnimatePresence mode="wait">
                {match ? (
                  <m.div key={match.handle} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-4 rounded-[12px] border border-green/70 bg-green/[0.04] p-4">
                    <Avatar name={match.name} size={42} />
                    <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[17px] font-semibold">{match.name}{match.verified && <Verified />}</p><p className="text-xs text-ink-3">{match.handle} · BlackStreet member since {match.since}</p></div>
                    <Badge tone="green" icon={CheckCircle2}>Name matched</Badge>
                  </m.div>
                ) : q.length >= 2 ? <p className="px-1 text-sm text-ink-3">No BlackStreet user matches “{q}”.</p> : null}
              </AnimatePresence>
            </Panel>
          )}
          <Panel title="Amount & note">
            <p className="mb-3 text-sm text-ink-2">Transfer amount</p>
            <AmountInput value={amt} onChange={(v) => setAmt(formatInputAmount(v))} />
            <p className={`mt-2 text-xs ${err && n > 0 ? 'text-red' : 'text-ink-3'}`}>{err && n > 0 ? err : `Available ${ngn(w.available)} · transfers between BlackStreet wallets are free`}</p>
            <div className="mt-5"><Textarea label="Note to recipient (optional)" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </Panel>
          <div className="flex items-center gap-4">
            <Button size="lg" icon={ArrowLeftRight} disabled={!can} loading={loading} className="group" onClick={async () => { setLoading(true); await sleep(900); setDone(transfer(n, who!.name, who!.handle)); setLoading(false) }}>Transfer {ngn(n)}<Shine /></Button>
            <Button variant="ghost" size="lg" onClick={() => nav('/wallet')}>Cancel</Button>
          </div>
        </div>
        <div className="space-y-5">
          <Panel title="Transfer summary">
            <Row label="Recipient" value={who?.name ?? '—'} />
            <Row label="Handle" value={who?.handle ?? '—'} />
            <Row label="Transfer fee" value={ngn(0)} />
            <Row label="Arrival" value="Instant (simulated)" />
            <div className="mt-2 border-t border-line pt-2"><Row label="Total debited" value={ngn(n)} strong valueClass="text-2xl" /></div>
          </Panel>
          <Panel title="Recent recipients" bodyClass="p-2">
            {directory.slice(0, 3).map((d) => (
              <button key={d.handle} onClick={() => { setType('user'); setQ(d.handle) }} className="group flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left hover:bg-surface-2">
                <Avatar name={d.name} size={34} /><div className="flex-1"><p className="text-sm font-medium">{d.name}</p><p className="text-xs text-ink-3">{d.handle}</p></div>
                <ChevronRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))}
          </Panel>
          <Notice tone="amber" icon={TriangleAlert} title="Internal transfers are not escrow-protected">Direct transfers settle immediately and cannot be reversed. For trades with someone you do not know, use a P2P order so funds are reserved first.</Notice>
        </div>
      </div>
      <SuccessDialog open={!!done} onClose={() => nav('/wallet')} title="Transfer sent"
        actions={<><Button variant="outline" onClick={() => nav(`/wallet/history/${done?.id}`)}>View receipt</Button><Button onClick={() => nav('/wallet')}>Back to wallet</Button></>}>
        {ngn(n)} landed in {who?.name}’s wallet instantly.
      </SuccessDialog>
    </div>
  )
}

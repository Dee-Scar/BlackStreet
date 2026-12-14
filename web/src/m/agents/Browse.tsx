import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowDownLeft, ArrowRightLeft, Check, CheckCircle2, Clock, Hourglass, XCircle, type LucideIcon, Info, ReceiptText, Search, SearchX, SlidersHorizontal, Star, Wallet, X } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type AgentRequest } from '@/store/app'
import { Avatar, Badge, Verified, type Tone } from '@/components/ui'
import { MHeader, MIconBtn, MSection, MSheet } from '@/components/mobile'
import { agentById, agents, platformsAll, type Agent } from '@/data/agents'
import { ago, cn, ngn } from '@/lib/utils'

/** Same labels and tones as the desktop request badges. */
export const reqStatus: Record<AgentRequest['status'], { l: string; t: Tone; icon: LucideIcon }> = {
  sent: { l: 'Pending', t: 'amber', icon: Clock }, accepted: { l: 'Accepted', t: 'blue', icon: CheckCircle2 }, awaiting_payment: { l: 'Awaiting payment', t: 'amber', icon: Clock },
  paid: { l: 'Funding', t: 'blue', icon: Hourglass }, funded: { l: 'Completed', t: 'green', icon: CheckCircle2 }, cancelled: { l: 'Cancelled', t: 'neutral', icon: XCircle },
}
type Sort = 'rating' | 'fee' | 'speed'

export default function MAgentsBrowse() {
  useTitle('Payment agents')
  const nav = useNavigate()
  const requests = useApp((s) => s.agentRequests)
  const [q, setQ] = useState('')
  const [plat, setPlat] = useState<string>('Exness')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [onlineOnly, setOnlineOnly] = useState(false)
  const [sort, setSort] = useState<Sort>('rating')
  const [filters, setFilters] = useState(false)

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return agents
      .filter((a) => (!plat || a.platforms.includes(plat)) && (!onlineOnly || a.online) && (!verifiedOnly || a.success >= 98.5))
      .filter((a) => !t || a.name.toLowerCase().includes(t) || a.platforms.some((p) => p.toLowerCase().includes(t)) || a.country.toLowerCase().includes(t))
      .sort((a, b) => (sort === 'fee' ? a.fee - b.fee : sort === 'speed' ? a.response - b.response : b.rating - a.rating))
  }, [q, plat, onlineOnly, verifiedOnly, sort])

  const chip = (on: boolean) => cn('h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition-colors', on ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface text-ink-2')

  return (
    <div>
      <MHeader title="Payment agents" right={<MIconBtn icon={SlidersHorizontal} label="Filters" dot={verifiedOnly || onlineOnly || sort !== 'rating'} onClick={() => setFilters(true)} />} />
      <label className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface px-4 focus-within:border-gold/60">
        <Search className="size-[18px] text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search agents, platforms, cities" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
        {q && <button type="button" aria-label="Clear" onClick={() => setQ('')}><X className="size-4 text-ink-3" /></button>}
      </label>
      <p className="mt-2.5 flex items-center gap-1.5 text-xs text-ink-3"><Info className="size-3.5 text-blue" />Introduction only — you settle directly with the agent.</p>

      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {platformsAll.slice(0, 5).map((p) => <button key={p} type="button" onClick={() => setPlat(plat === p ? '' : p)} className={chip(plat === p)}>{p}</button>)}
        <button type="button" onClick={() => setVerifiedOnly((v) => !v)} className={chip(verifiedOnly)}>Verified</button>
        <button type="button" onClick={() => setOnlineOnly((v) => !v)} className={chip(onlineOnly)}>Online</button>
      </div>

      <div className="mt-3 space-y-2.5">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((a) => <AgentCard key={a.id} a={a} onOpen={() => nav(`/agents/${a.id}`)} onHire={() => nav(`/agents/${a.id}/fund/${(a.services.find((s) => s.platform === plat && s.status !== 'unavailable') ?? a.services[0]!).id}`)} />)}
        </AnimatePresence>
        {list.length === 0 && <div className="flex flex-col items-center py-12 text-center"><SearchX className="size-9 text-ink-3" /><p className="mt-3 font-display font-semibold">No agents match</p><button type="button" onClick={() => { setQ(''); setPlat(''); setOnlineOnly(false); setVerifiedOnly(false) }} className="mt-2 text-sm font-semibold text-gold">Clear filters</button></div>}
      </div>

      {requests.length > 0 && (
        <MSection title="Your funding requests" action="View all" onAction={() => nav(`/agents/requests/${requests[0]!.id}`)}>
          <div className="space-y-2.5">
            {requests.slice(0, 3).map((r) => {
              const a = agentById(r.agentId)
              const st = reqStatus[r.status]
              const wd = /withdraw/i.test(a?.services.find((s) => s.id === r.serviceId)?.name ?? '')
              return (
                <button key={r.id} type="button" onClick={() => nav(`/agents/requests/${r.id}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left active:bg-surface-2">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-gold">{wd ? <ArrowDownLeft className="size-[18px]" /> : <Wallet className="size-[18px]" />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{r.platform.split(' — ')[0]} {wd ? 'withdrawal' : 'funding'} · {r.account.slice(-4)}</span><span className="block truncate text-xs text-ink-3">{a?.name} · {ago(r.createdAt)}</span></span>
                  <span className="text-right"><span className="block font-display text-[15px] font-bold num">{ngn(r.ngn, 0)}</span><Badge tone={st.t} icon={st.icon} className="mt-1 px-2 py-[2px] text-[10.5px] [&_svg]:size-3">{st.l}</Badge></span>
                </button>
              )
            })}
          </div>
        </MSection>
      )}

      <MSheet open={filters} onClose={() => setFilters(false)} title="Sort & filter">
        <p className="mb-2 text-[13px] text-ink-2">Sort by</p>
        <div className="grid grid-cols-3 gap-2">
          {([['rating', 'Top rated'], ['fee', 'Lowest fee'], ['speed', 'Fastest']] as const).map(([k, l]) => <button key={k} type="button" onClick={() => setSort(k)} className={cn('h-11 rounded-[12px] border text-[13px] font-semibold', sort === k ? 'border-gold bg-gold/[0.1] text-gold' : 'border-line bg-surface-2')}>{l}</button>)}
        </div>
        <div className="mt-4 space-y-2">
          {([['Verified agents only', verifiedOnly, setVerifiedOnly], ['Online now', onlineOnly, setOnlineOnly]] as const).map(([l, v, set]) => (
            <button key={l} type="button" onClick={() => set(!v)} className="flex w-full items-center justify-between rounded-[12px] border border-line bg-surface-2 px-4 py-3.5 text-[15px] font-medium">{l}<span className={cn('grid size-5 place-items-center rounded-[6px] border', v ? 'border-gold bg-gold text-on-gold' : 'border-line-strong')}>{v && <Check className="size-3.5" strokeWidth={3} />}</span></button>
          ))}
        </div>
        <button type="button" onClick={() => setFilters(false)} className="mt-5 h-12 w-full rounded-[14px] bg-gold font-semibold text-on-gold">Show {list.length} agents</button>
      </MSheet>
    </div>
  )
}

function AgentCard({ a, onOpen, onHire }: { a: Agent; onOpen: () => void; onHire: () => void }) {
  const busy = a.services.every((s) => s.status !== 'available')
  return (
    <m.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} className="rounded-[16px] border border-line bg-surface p-4">
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 text-left">
        <Avatar name={a.name} size={42} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="truncate">{a.name}</span>{a.success >= 98.5 && <Verified compact />}</span>
          <span className="block truncate text-xs text-ink-3">{a.platforms.join(' · ')}</span>
        </span>
        <span className={cn('flex shrink-0 items-center gap-1.5 text-xs font-semibold', !a.online ? 'text-ink-3' : busy ? 'text-amber' : 'text-green')}><span className={cn('size-1.5 rounded-full', !a.online ? 'bg-ink-3' : busy ? 'bg-amber' : 'bg-green')} />{!a.online ? 'Offline' : busy ? 'Busy' : 'Online'}</span>
      </button>
      <div className="mt-3 flex items-center gap-4 text-xs text-ink-2">
        <span className="flex items-center gap-1"><Star className="size-3.5 text-ink-3" />{a.rating}</span>
        <span className="flex items-center gap-1"><ArrowRightLeft className="size-3.5 text-ink-3" />{a.funded.toLocaleString()} funded</span>
        <span className="flex items-center gap-1"><ReceiptText className="size-3.5 text-ink-3" />{a.fee}% fee</span>
        <button type="button" onClick={onHire} className="ml-auto h-9 rounded-[10px] bg-gold px-4 text-[13px] font-semibold text-on-gold active:scale-95">Hire</button>
      </div>
    </m.div>
  )
}

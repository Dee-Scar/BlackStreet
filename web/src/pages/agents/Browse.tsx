import { useMemo, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Info, Search, Star, CircleCheck, Clock, X, ChevronDown, ChevronLeft, ChevronRight, Bookmark, UserSearch } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Button, Empty, Tabs, Tag, Verified } from '@/components/ui'
import { Shine, Spotlight } from '@/components/fx'
import { agents, platformsAll, type Agent } from '@/data/agents'
import { cn } from '@/lib/utils'

type Tab = 'all' | 'online' | 'top' | 'used' | 'saved'
type Sort = 'Fastest credit' | 'Lowest fee' | 'Highest rated' | 'Most funded'

function Dropdown<T extends string>({ label, value, options, onChange, active }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void; active?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={cn('flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] transition-colors', active ? 'border-gold/70 text-ink' : 'border-line bg-surface text-ink-2 hover:text-ink')}>
        {label}: {value}<ChevronDown className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <m.div initial={{ opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4 }} className="absolute top-full left-0 z-30 mt-1.5 min-w-[180px] overflow-hidden rounded-[12px] border border-line-strong bg-surface-2 py-1 shadow-2xl">
            {options.map((o) => <button key={o} onMouseDown={() => onChange(o)} className={cn('block w-full px-4 py-2 text-left text-sm hover:bg-surface-3', o === value ? 'text-gold' : 'text-ink-2')}>{o}</button>)}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function AgentCard({ a, i = 0 }: { a: Agent; i?: number }) {
  const nav = useNavigate()
  const saved = useApp((s) => s.following.includes('agent:' + a.id))
  const toggle = useApp((s) => s.toggleFollow)
  return (
    <m.div layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0, scale: 0.97 }}>
      <Spotlight className="card h-full p-5" onClick={() => nav(`/agents/${a.id}`)}>
        <div className="flex items-start gap-3">
          <Avatar name={a.name} size={44} online={a.online} />
          <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 font-display text-[16px] font-semibold"><span className="truncate">{a.name}</span><Verified compact /></p><p className="truncate text-xs text-ink-3">{a.handle} · {a.mode}</p></div>
          <button onClick={(e) => { e.stopPropagation(); toggle('agent:' + a.id) }} aria-label="Save agent" className={cn('rounded-md p-1 transition-colors', saved ? 'text-gold' : 'text-ink-3 opacity-0 group-hover/spot:opacity-100 hover:text-ink')}><Bookmark className={cn('size-4', saved && 'fill-gold')} /></button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">{a.platforms.map((p) => <Tag key={p}>{p}</Tag>)}</div>
        <div className="mt-4 flex items-center gap-4 text-[13px] text-ink-2">
          <span className="flex items-center gap-1.5"><Star className="size-3.5 text-gold" />{a.rating.toFixed(1)} ({a.reviews})</span>
          <span className="flex items-center gap-1.5"><CircleCheck className="size-3.5" />{a.funded.toLocaleString()} funded</span>
          <span className="flex items-center gap-1.5"><Clock className="size-3.5" />~{a.response} min</span>
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
          <div><p className="text-[11px] text-ink-3">Agent fee from</p><p className="font-display text-lg font-bold">{a.fee.toFixed(1)}%</p></div>
          <span className="group relative inline-flex h-11 items-center overflow-hidden rounded-[10px] bg-gold px-5 font-display text-sm font-semibold text-on-gold">View agent<Shine /></span>
        </div>
      </Spotlight>
    </m.div>
  )
}

const PER = 6
export default function AgentsBrowse() {
  useTitle('Payment Agents', '126 verified agents across 14 countries')
  const following = useApp((s) => s.following)
  const requests = useApp((s) => s.agentRequests)
  const [q, setQ] = useState('')
  const [platform, setPlatform] = useState<string>('Any')
  const [dir, setDir] = useState<'Any' | 'Funding' | 'Payouts'>('Any')
  const [rating, setRating] = useState<'Any' | '4.5+' | '4.8+'>('Any')
  const [online, setOnline] = useState(false)
  const [sort, setSort] = useState<Sort>('Fastest credit')
  const [tab, setTab] = useState<Tab>('all')
  const [page, setPage] = useState(1)

  const list = useMemo(() => {
    let l = agents.filter((a) => {
      const s = q.trim().toLowerCase()
      if (s && !(a.name.toLowerCase().includes(s) || a.platforms.some((p) => p.toLowerCase().includes(s)) || a.handle.includes(s))) return false
      if (platform !== 'Any' && !a.platforms.includes(platform)) return false
      if (dir === 'Funding' && a.mode === 'payouts only') return false
      if (dir === 'Payouts' && a.mode === 'funding only') return false
      if (rating !== 'Any' && a.rating < parseFloat(rating)) return false
      if ((online || tab === 'online') && !a.online) return false
      if (tab === 'top' && a.rating < 4.85) return false
      if (tab === 'used' && !requests.some((r) => r.agentId === a.id)) return false
      if (tab === 'saved' && !following.includes('agent:' + a.id)) return false
      return true
    })
    l = [...l].sort((a, b) => sort === 'Fastest credit' ? a.response - b.response : sort === 'Lowest fee' ? a.fee - b.fee : sort === 'Highest rated' ? b.rating - a.rating : b.funded - a.funded)
    return l
  }, [q, platform, dir, rating, online, sort, tab, following, requests])
  useEffect(() => setPage(1), [q, platform, dir, rating, online, sort, tab])
  const pages = Math.max(1, Math.ceil(list.length / PER))
  const shown = list.slice((page - 1) * PER, page * PER)
  const filtered = q || platform !== 'Any' || dir !== 'Any' || rating !== 'Any' || online

  return (
    <div>
      <div className="mb-5 flex gap-3 rounded-[14px] border border-blue/60 bg-blue/[0.06] px-5 py-4 text-[13px] leading-relaxed text-ink-2">
        <Info className="mt-0.5 size-4 shrink-0 text-blue" />
        Payment Agents are independent, verified individuals who fund and withdraw from trading wallets on your behalf — Exness, Deriv, JustMarkets, Alipay and more. BlackStreet introduces and verifies agents; it does not hold funds or settle payments on their behalf. You settle directly with the agent.
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <div className="flex h-11 w-[260px] items-center gap-2.5 rounded-full border border-line bg-surface px-4 focus-within:border-gold">
          <Search className="size-4 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by agent name or trading platform" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
          {q && <button onClick={() => setQ('')}><X className="size-3.5 text-ink-3" /></button>}
        </div>
        <Dropdown label="Platform" value={platform} options={['Any', ...platformsAll]} onChange={setPlatform} active={platform !== 'Any'} />
        <Dropdown label="Direction" value={dir} options={['Any', 'Funding', 'Payouts'] as const} onChange={setDir} active={dir !== 'Any'} />
        <Dropdown label="Rating" value={rating} options={['Any', '4.5+', '4.8+'] as const} onChange={setRating} active={rating !== 'Any'} />
        <button onClick={() => setOnline((v) => !v)} className={cn('flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] transition-colors', online ? 'border-gold bg-gold/[0.08] text-gold' : 'border-line text-ink-2 hover:text-ink')}>
          {online && <span className="size-1.5 rounded-full bg-green" />}Online now{online && <X className="size-3.5" />}
        </button>
        <div className="ml-auto"><Dropdown label="Sort" value={sort} options={['Fastest credit', 'Lowest fee', 'Highest rated', 'Most funded'] as const} onChange={setSort} /></div>
      </div>
      <Tabs id="agenttabs" className="mb-5" value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All agents' }, { value: 'online', label: 'Online now' }, { value: 'top', label: 'Top rated' }, { value: 'used', label: 'Previously used' }, { value: 'saved', label: 'Saved' }]} />
      <div className="mb-4 flex items-center justify-between text-sm text-ink-2">
        <span>Showing {shown.length} of {filtered || tab !== 'all' ? list.length : 126} agents {platform !== 'Any' ? `funding ${platform}` : 'funding your platforms'}</span>
        {filtered && <button onClick={() => { setQ(''); setPlatform('Any'); setDir('Any'); setRating('Any'); setOnline(false) }} className="text-[13px] font-semibold text-gold hover:underline">Clear filters</button>}
      </div>
      {shown.length === 0 ? (
        <div className="card"><Empty icon={tab === 'saved' ? Bookmark : UserSearch} title={tab === 'saved' ? 'No saved agents yet' : 'No agents match'}>{tab === 'saved' ? 'Tap the bookmark on any agent card to keep them here.' : 'Try a different platform or remove a filter.'}</Empty></div>
      ) : (
        <m.div layout className="grid grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">{shown.map((a, i) => <AgentCard key={a.id} a={a} i={i} />)}</AnimatePresence>
        </m.div>
      )}
      {pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <Button variant="outline" size="icon" disabled={page === 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous"><ChevronLeft className="size-4" /></Button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => <button key={n} onClick={() => setPage(n)} className={cn('size-10 rounded-[10px] border text-sm font-semibold transition-colors', n === page ? 'border-gold bg-gold text-on-gold' : 'border-line text-ink-2 hover:text-ink')}>{n}</button>)}
          <Button variant="outline" size="icon" disabled={page === pages} onClick={() => setPage((p) => p + 1)} aria-label="Next"><ChevronRight className="size-4" /></Button>
        </div>
      )}
    </div>
  )
}

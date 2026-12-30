import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Check, Plus, Radio, Search, TrendingUp, Users, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { MHeader } from '@/components/mobile'
import { communities, type Community } from '@/data/social'
import { cn, ngn } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { GroupTile, MJoinSheet } from './shared'

type F = 'foryou' | 'trading' | 'payments' | 'free' | 'joined'

export default function MCommunities() {
  useTitle('Communities')
  const nav = useNavigate()
  const joined = useApp((s) => s.joined)
  const toggleJoin = useApp((s) => s.toggleJoin)
  const [f, setF] = useState<F>('foryou')
  const [q, setQ] = useState('')
  const [pay, setPay] = useState<Community | null>(null)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return communities
      .filter((c) => (f === 'trading' ? c.category === 'Forex' || c.category === 'Crypto' : f === 'payments' ? c.category === 'Business' || c.category === 'Importers' : f === 'free' ? c.price === 0 : f === 'joined' ? joined.includes(c.id) : true))
      .filter((c) => !t || c.name.toLowerCase().includes(t) || c.desc.toLowerCase().includes(t))
  }, [f, q, joined])
  const join = (c: Community) => (c.price ? setPay(c) : (toggleJoin(c.id), toast.success(`You joined ${c.name}`)))

  return (
    <div>
      <MHeader title="Communities" right={<button type="button" aria-label="Create community" onClick={() => toast('Community creation', { description: 'Verified merchants can create communities from Settings.' })} className="grid size-10 place-items-center rounded-full bg-gold text-on-gold active:scale-95"><Plus className="size-5" /></button>} />
      <label className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface px-4 focus-within:border-gold/60">
        <Search className="size-[18px] text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search communities" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
        {q && <button type="button" aria-label="Clear" onClick={() => setQ('')}><X className="size-4 text-ink-3" /></button>}
      </label>
      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {([['foryou', 'For you'], ['trading', 'Trading'], ['payments', 'Payments'], ['free', 'Free'], ['joined', `Joined · ${joined.filter((j) => !j.startsWith('room:')).length}`]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setF(k)} className={cn('h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium', f === k ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface text-ink-2')}>{l}</button>
        ))}
      </div>
      <div className="mt-3 space-y-2.5">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((c) => {
            const isIn = joined.includes(c.id)
            return (
              <m.div layout key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[16px] border border-line bg-surface p-3.5">
                <button type="button" onClick={() => nav(`/communities/${c.id}`)} className="flex w-full items-center gap-3 text-left">
                  <GroupTile name={c.name} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{c.name}</span><span className="block text-xs text-ink-3">{LIVE ? c.category : `${c.members.toLocaleString()} members · ${c.online} online`}</span></span>
                </button>
                <div className="mt-3 flex items-center">
                  {c.price
                    ? <span className="flex items-center gap-1.5 text-[13px] font-medium text-gold">{c.category === 'Crypto' ? <Radio className="size-4" /> : <TrendingUp className="size-4" />}Paid · {ngn(c.price, 0)}/mo</span>
                    : <span className="flex items-center gap-1.5 text-[13px] font-medium text-green"><Users className="size-4" />Free</span>}
                  {isIn
                    ? <button type="button" onClick={() => nav(`/communities/${c.id}`)} className="ml-auto flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong px-3.5 text-[13px] font-semibold"><Check className="size-3.5 text-green" />Open</button>
                    : <button type="button" onClick={() => join(c)} className={cn('ml-auto h-9 rounded-[10px] px-4 text-[13px] font-semibold active:scale-95', c.price ? 'bg-gold text-on-gold' : 'border border-line-strong bg-surface-2')}>{c.price ? 'Subscribe' : 'Join'}</button>}
                </div>
              </m.div>
            )
          })}
        </AnimatePresence>
        {list.length === 0 && <p className="py-10 text-center text-sm text-ink-3">No communities here yet.</p>}
      </div>
      {pay && <MJoinSheet open={!!pay} onClose={() => setPay(null)} name={pay.name} price={pay.price} onJoined={() => toggleJoin(pay.id)} />}
    </div>
  )
}

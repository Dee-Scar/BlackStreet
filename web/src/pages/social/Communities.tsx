import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Plus, Search, ChevronDown, ArrowLeftRight, Bitcoin, Ship, Briefcase, GraduationCap, Landmark, Lock, Globe, Check, RefreshCw, X, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, Empty, Field, LinkMore, Modal, Select, Textarea, Toggle } from '@/components/ui'
import { GridBackdrop, Shine } from '@/components/fx'
import { categories, communities, type Community } from '@/data/social'
import { cn, ngn, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { JoinPaidModal } from './JoinModal'

const catIcon = { Forex: ArrowLeftRight, Crypto: Bitcoin, Importers: Ship, Business: Briefcase, Learning: GraduationCap, Investing: Landmark } as const

function Pill<T extends string>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <button onClick={() => onChange(options[(options.indexOf(value) + 1) % options.length]!)} className={cn('flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-colors', value === options[0] ? 'border-line text-ink-2 hover:text-ink' : 'border-gold/70 text-gold')}>
      {value}<ChevronDown className="size-3.5" />
    </button>
  )
}

export function CommunityCard({ c, i = 0 }: { c: Community; i?: number }) {
  const nav = useNavigate()
  const joined = useApp((s) => s.joined.includes(c.id))
  const toggleJoin = useApp((s) => s.toggleJoin)
  const [pay, setPay] = useState(false)
  const join = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (joined) return nav(`/communities/${c.id}`)
    if (c.price) return setPay(true)
    toggleJoin(c.id); toast.success(`You joined ${c.name}`)
  }
  return (
    <m.article layout initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      onClick={() => nav(`/communities/${c.id}`)} className="card group cursor-pointer overflow-hidden transition-[border,transform] duration-300 hover:-translate-y-1 hover:border-line-strong">
      <div className="relative h-[115px] overflow-hidden">
        <img src={c.img} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface/60 to-transparent" />
        {joined && <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-green px-2 py-0.5 text-[10px] font-bold text-on-gold"><Check className="size-3" />JOINED</span>}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between"><h3 className="font-display text-[17px] font-semibold group-hover:text-gold">{c.name}</h3>{c.private ? <Lock className="size-4 text-gold" /> : <Globe className="size-4 text-gold" />}</div>
        <p className="mt-1 text-xs text-ink-3">{c.category}{LIVE ? '' : ` · ${c.members.toLocaleString()} members`}</p>
        <p className="mt-3 line-clamp-2 min-h-[40px] text-[13px] text-ink-2">{c.desc}</p>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
          <p className="text-sm">{c.price ? <><span className="font-display font-bold text-gold">{ngn(c.price, 0)}</span> <span className="text-xs text-ink-3">/month</span></> : <><span className="font-display font-bold text-green">Free</span> <span className="text-xs text-ink-3">to join</span></>}</p>
          <Button size="sm" variant={joined ? 'secondary' : 'outline'} icon={joined ? Check : undefined} onClick={join}>{joined ? 'Open' : 'Join'}</Button>
        </div>
      </div>
      <JoinPaidModal open={pay} onClose={() => setPay(false)} name={c.name} price={c.price} members={c.members} onJoined={() => toggleJoin(c.id)} />
    </m.article>
  )
}

export default function Communities() {
  useTitle('Communities', 'Join the rooms where African money actually moves')
  const [q, setQ] = useState('')
  const [price, setPrice] = useState<'Any price' | 'Free' | 'Paid'>('Any price')
  const [size, setSize] = useState<'Any size' | 'Under 3k' | '3k+'>('Any size')
  const [sort, setSort] = useState<'Newest' | 'Most members' | 'Most active'>('Newest')
  const [cat, setCat] = useState<string | null>(null)
  const [seed, setSeed] = useState(0)
  const [create, setCreate] = useState(false)
  const [form, setForm] = useState({ name: '', category: 'Forex', desc: '', paid: true, price: '5000' })
  const [busy, setBusy] = useState(false)

  const filtered = useMemo(() => {
    let l = communities.filter((c) => (!q || (c.name + c.desc + c.owner + c.category).toLowerCase().includes(q.toLowerCase())) && (!cat || c.category === cat || (cat === 'Importers' && c.id === 'importers-guild'))
      && (price === 'Any price' || (price === 'Free' ? !c.price : c.price > 0)) && (size === 'Any size' || (size === 'Under 3k' ? c.members < 3000 : c.members >= 3000)))
    if (sort === 'Most members') l = [...l].sort((a, b) => b.members - a.members)
    if (sort === 'Most active') l = [...l].sort((a, b) => b.online - a.online)
    return l
  }, [q, cat, price, size, sort])
  const searching = !!(q || cat || price !== 'Any price' || size !== 'Any size')
  const recommended = useMemo(() => [...communities.slice(4)].sort(() => (seed ? Math.random() - 0.5 : 0)), [seed])

  const submit = async () => { setBusy(true); await sleep(1100); setBusy(false); setCreate(false); toast.success('Community submitted for review', { description: 'We verify every creator. You will hear back within 48 hours.' }) }

  return (
    <div>
      <section className="card relative mb-6 overflow-hidden p-7">
        <GridBackdrop />
        <div className="relative flex items-center justify-between gap-6">
          <div><h1 className="font-display text-[30px] font-bold">Find your circle</h1><p className="mt-1.5 text-[15px] text-ink-2">Paid and free communities run by traders, importers and founders. Subscribe monthly, or request access to private rooms.</p></div>
          <Button size="lg" icon={Plus} className="group" onClick={() => setCreate(true)}>Create a community<Shine /></Button>
        </div>
      </section>
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-[340px] items-center gap-2.5 rounded-full border border-line bg-surface px-4 focus-within:border-gold"><Search className="size-4 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search communities, topics or creators" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />{q && <button onClick={() => setQ('')}><X className="size-3.5 text-ink-3" /></button>}</div>
        <div className="ml-auto flex gap-2"><Pill value={price} options={['Any price', 'Free', 'Paid'] as const} onChange={setPrice} /><Pill value={size} options={['Any size', 'Under 3k', '3k+'] as const} onChange={setSize} /><Pill value={sort} options={['Newest', 'Most members', 'Most active'] as const} onChange={setSort} /></div>
      </div>
      <div className="mb-8 grid grid-cols-6 gap-3">
        {categories.map((c) => {
          const I = catIcon[c.name]
          const on = cat === c.name
          return (
            <m.button key={c.name} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} onClick={() => setCat(on ? null : c.name)} className={cn('flex items-center gap-3 rounded-[12px] border p-3.5 text-left transition-colors', on ? 'border-gold bg-gold/[0.08]' : 'border-line bg-surface hover:border-line-strong')}>
              <span className={cn('grid size-8 place-items-center rounded-[8px]', on ? 'bg-gold text-on-gold' : 'bg-surface-3 text-gold')}><I className="size-4" /></span>
              <span><span className="block font-display text-sm font-semibold">{c.name}</span><span className="text-[11px] text-ink-3">{c.groups} groups</span></span>
            </m.button>
          )
        })}
      </div>
      <AnimatePresence mode="wait">
        {searching ? (
          <m.section key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-xl font-semibold">{filtered.length} result{filtered.length === 1 ? '' : 's'}</h2><p className="text-[13px] text-ink-3">{cat ? `${cat} communities` : 'Matching your filters'}</p></div><button onClick={() => { setQ(''); setCat(null); setPrice('Any price'); setSize('Any size') }} className="text-[13px] font-semibold text-gold">Clear all</button></div>
            {filtered.length ? <div className="grid grid-cols-4 gap-4">{filtered.map((c, i) => <CommunityCard key={c.id} c={c} i={i} />)}</div> : <div className="card"><Empty icon={SearchX} title="No communities found">Try another topic, or create the community you are looking for.</Empty></div>}
          </m.section>
        ) : (
          <m.div key="browse" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <section className="mb-8">
              <div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-xl font-semibold">Trending this week</h2><p className="text-[13px] text-ink-3">Fastest growing rooms across the continent</p></div><LinkMore onClick={() => setSort('Most members')}>See all</LinkMore></div>
              <div className="grid grid-cols-4 gap-4">{communities.slice(0, 4).map((c, i) => <CommunityCard key={c.id} c={c} i={i} />)}</div>
            </section>
            <section>
              <div className="mb-4 flex items-end justify-between"><div><h2 className="font-display text-xl font-semibold">Recommended for you</h2><p className="text-[13px] text-ink-3">Based on your FX activity and saved agents</p></div>
                <button onClick={() => setSeed((s) => s + 1)} className="group flex items-center gap-1.5 text-[13px] font-semibold text-gold">Refresh<RefreshCw className="size-3.5 transition-transform duration-500 group-hover:rotate-180" /></button></div>
              <m.div layout className="grid grid-cols-4 gap-4">{recommended.map((c, i) => <CommunityCard key={c.id} c={c} i={i} />)}</m.div>
            </section>
          </m.div>
        )}
      </AnimatePresence>

      <Modal open={create} onClose={() => setCreate(false)} width={560}>
        <h3 className="font-display text-[22px] font-bold">Create a community</h3>
        <p className="mt-1 text-sm text-ink-2">Every community is reviewed before it goes live. Creators must be Tier 2 verified.</p>
        <div className="mt-5 space-y-4">
          <Field label="Community name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Abuja Import Desk" />
          <div><p className="mb-2 text-[13px] font-medium">Category</p><Select value={form.category} onChange={(v) => setForm({ ...form, category: v })} options={categories.map((c) => c.name)} /></div>
          <Textarea label="What is it about?" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} rows={3} placeholder="One or two sentences members will see on the card." />
          <div className="flex items-center justify-between rounded-[12px] border border-line bg-surface-2 p-4"><div><p className="text-sm font-semibold">Paid membership</p><p className="text-xs text-ink-3">Members pay monthly from their BlackStreet wallet</p></div><Toggle on={form.paid} onChange={(v) => setForm({ ...form, paid: v })} /></div>
          <AnimatePresence>{form.paid && <m.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}><Field label="Monthly price (₦)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '') })} inputMode="numeric" /></m.div>}</AnimatePresence>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setCreate(false)}>Cancel</Button><Button loading={busy} disabled={form.name.trim().length < 3 || form.desc.trim().length < 10} onClick={submit}>Submit for review</Button></div>
      </Modal>
    </div>
  )
}

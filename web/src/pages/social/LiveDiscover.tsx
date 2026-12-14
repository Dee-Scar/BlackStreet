import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Headphones, Mic, Users, Volume2, Timer, Video, Lock, LockOpen, Mail, Search, ChevronDown, CalendarDays, PlayCircle, Bell, Check, Radio } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, Empty, Tabs } from '@/components/ui'
import { Shine } from '@/components/fx'
import { rooms, scheduled, type Room } from '@/data/social'
import { cn, ngn } from '@/lib/utils'
import { JoinPaidModal } from './JoinModal'

const Live = () => <span className="inline-flex items-center gap-1 rounded-[5px] bg-red px-1.5 py-0.5 text-[10px] font-bold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" />LIVE</span>
const recordings = [
  { id: 'r1', title: 'How the December FX window really works', group: 'Lagos FX Traders', len: '48 min', when: '3 days ago', plays: 1204 },
  { id: 'r2', title: 'Stablecoin settlement for importers', group: 'Stablecoin Settlement', len: '1 h 12 min', when: 'Last week', plays: 860 },
  { id: 'r3', title: 'Agent payout clinic #14', group: 'Abuja Agents Only', len: '36 min', when: '2 weeks ago', plays: 412 },
]

export default function LiveDiscover() {
  useTitle('BlackStreet Live', `${rooms.length} community rooms live now`)
  const nav = useNavigate()
  const joined = useApp((s) => s.joined)
  const toggleJoin = useApp((s) => s.toggleJoin)
  const [tab, setTab] = useState<'live' | 'mine' | 'scheduled' | 'rec'>('live')
  const [q, setQ] = useState('')
  const [access, setAccess] = useState<'All access' | 'Open' | 'Paid' | 'Invite only'>('All access')
  const [unlock, setUnlock] = useState<Room | null>(null)
  const [requested, setRequested] = useState<string[]>([])
  const [reminders, setReminders] = useState<string[]>([])
  const featured = rooms[0]!
  const has = (r: Room) => r.access === 'open' || joined.includes('room:' + r.id)

  const list = useMemo(() => rooms.slice(1).filter((r) => (!q || (r.group + r.title).toLowerCase().includes(q.toLowerCase()))
    && (access === 'All access' || (access === 'Open' ? r.access === 'open' : access === 'Paid' ? r.access === 'paid' : r.access === 'invite'))
    && (tab !== 'mine' || has(r))), [q, access, tab, joined]) // eslint-disable-line

  const Meta = ({ r }: { r: Room }) => <span className="flex items-center gap-4 text-[11px] text-ink-3"><span className="flex items-center gap-1"><Users className="size-3" />{r.listeners} in the room</span><span className="flex items-center gap-1"><Volume2 className="size-3" />{r.speakers} speaking</span></span>

  return (
    <div>
      <h1 className="font-display text-[30px] font-bold">BlackStreet Live</h1>
      <p className="mt-1 mb-6 text-sm text-ink-2">Communities host live audio and video rooms. Join a room from a group you belong to, or unlock a paid group to get in.</p>
      <m.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative mb-6 flex items-center gap-5 overflow-hidden rounded-[16px] border border-gold/70 bg-[linear-gradient(110deg,#d5ad6212,transparent_60%)] p-6">
        <span className="relative grid size-16 place-items-center rounded-[14px] font-display text-xl font-bold text-gold" style={{ background: featured.color }}>{featured.initials}
          <span className="absolute -inset-1 animate-ping rounded-[16px] border border-gold/30 [animation-duration:2.4s]" /></span>
        <div className="flex-1">
          <p className="flex items-center gap-2 text-[13px]"><Live /><span className="font-semibold text-gold">{featured.group}</span><span className="text-ink-3">· your group</span></p>
          <h2 className="mt-1 font-display text-[24px] font-bold">{featured.title}</h2>
          <p className="mt-1 flex gap-4 text-xs text-ink-3"><span className="flex items-center gap-1"><Mic className="size-3" />{featured.kind} room</span><span className="flex items-center gap-1"><Users className="size-3" />{featured.listeners} in the room</span><span className="flex items-center gap-1"><Volume2 className="size-3" />{featured.speakers} speaking</span><span className="flex items-center gap-1"><Timer className="size-3" />started {featured.startedMin}m ago</span></p>
        </div>
        <Button size="lg" icon={Headphones} className="group" onClick={() => nav(`/live/${featured.id}`)}>Join room<Shine /></Button>
      </m.section>

      <section className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-line px-5 pt-4">
          <Tabs id="livetabs" className="flex-1 border-0" value={tab} onChange={setTab} tabs={[{ value: 'live', label: 'Live now' }, { value: 'mine', label: 'My groups' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'rec', label: 'Recordings' }]} />
          <div className="mb-3 flex h-10 w-56 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 focus-within:border-gold"><Search className="size-4 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search groups" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" /></div>
          <button onClick={() => setAccess((a) => (['All access', 'Open', 'Paid', 'Invite only'] as const)[((['All access', 'Open', 'Paid', 'Invite only'] as const).indexOf(a) + 1) % 4]!)} className={cn('mb-3 flex h-10 items-center gap-2 rounded-full border px-4 text-[13px]', access === 'All access' ? 'border-line text-ink-2' : 'border-gold/70 text-gold')}>{access}<ChevronDown className="size-3.5" /></button>
        </div>
        <AnimatePresence mode="wait">
          <m.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {(tab === 'live' || tab === 'mine') && (list.length === 0 ? <Empty icon={Radio} title="No rooms match">Try another filter, or unlock a paid group.</Empty> : list.map((r, i) => (
              <m.div key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.05 } }} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0 hover:bg-surface-2/50">
                <span className="grid size-12 shrink-0 place-items-center rounded-[12px] font-display text-lg font-bold" style={{ background: r.color }}>{r.initials}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2"><Live /><span className="font-display font-semibold">{r.group}</span>
                    <span className="flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-ink-2">{r.kind === 'Video' ? <Video className="size-3" /> : <Mic className="size-3" />}{r.kind}</span>
                    {r.access === 'paid' && <span className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold', has(r) ? 'bg-green-soft text-green' : 'bg-gold-soft text-gold')}>{has(r) ? <Check className="size-3" /> : <Lock className="size-3" />}{has(r) ? 'Member' : `${ngn(r.price!, 0)} / month`}</span>}
                    {r.access === 'invite' && <span className="flex items-center gap-1 rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-ink-3"><Lock className="size-3" />Invite only</span>}</p>
                  <p className={cn('mt-1 flex items-center gap-1.5 text-[13px]', has(r) ? 'text-ink-2' : 'text-ink-3')}>{!has(r) && <Lock className="size-3" />}{r.title}</p>
                  <div className="mt-1"><Meta r={r} /></div>
                </div>
                {has(r) ? <Button icon={Headphones} onClick={() => nav(`/live/${r.id}`)}>Join room</Button>
                  : r.access === 'paid' ? <Button variant="outline" icon={LockOpen} onClick={() => setUnlock(r)}>Unlock group</Button>
                    : <Button variant="outline" icon={requested.includes(r.id) ? Check : Mail} disabled={requested.includes(r.id)} onClick={() => { setRequested((x) => [...x, r.id]); toast.success('Access requested', { description: `${r.group} admins will review your request.` }) }}>{requested.includes(r.id) ? 'Requested' : 'Request access'}</Button>}
              </m.div>
            )))}
            {tab === 'scheduled' && scheduled.map((s) => (
              <div key={s.id} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-0">
                <span className="grid size-12 place-items-center rounded-[12px] bg-gold-soft text-gold"><CalendarDays className="size-5" /></span>
                <div className="flex-1"><p className="font-display font-semibold">{s.title}</p><p className="text-xs text-ink-3">{s.group} · {s.when}{s.going ? ` · ${s.going + (reminders.includes(s.id) ? 1 : 0)} going` : ''}</p></div>
                <Button variant={reminders.includes(s.id) ? 'secondary' : 'outline'} icon={reminders.includes(s.id) ? Check : Bell} onClick={() => { setReminders((x) => (x.includes(s.id) ? x.filter((y) => y !== s.id) : [...x, s.id])); if (!reminders.includes(s.id)) toast.success('We will remind you 10 minutes before') }}>{reminders.includes(s.id) ? 'Reminder set' : 'Remind me'}</Button>
              </div>
            ))}
            {tab === 'rec' && recordings.map((r) => (
              <button key={r.id} onClick={() => toast('Playing recording', { description: r.title })} className="flex w-full items-center gap-4 border-b border-line px-5 py-4 text-left last:border-0 hover:bg-surface-2/50">
                <PlayCircle className="size-10 text-gold" /><div className="flex-1"><p className="font-display font-semibold">{r.title}</p><p className="text-xs text-ink-3">{r.group} · {r.len} · {r.when}</p></div><span className="text-xs text-ink-3">{r.plays.toLocaleString()} plays</span>
              </button>
            ))}
          </m.div>
        </AnimatePresence>
      </section>
      {unlock && <JoinPaidModal open={!!unlock} onClose={() => setUnlock(null)} kind="room" name={unlock.group} price={unlock.price!} members={unlock.groupMembers} onJoined={() => toggleJoin('room:' + unlock.id)} />}
    </div>
  )
}

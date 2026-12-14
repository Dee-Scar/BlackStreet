import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { CalendarClock, Headphones, Lock, Mic, Radio } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MHeader, MSection } from '@/components/mobile'
import { rooms, scheduled } from '@/data/social'
import { cn } from '@/lib/utils'

export default function MLiveDiscover() {
  useTitle('BlackStreet Live')
  const nav = useNavigate()
  const joined = useApp((s) => s.joined)
  const featured = [...rooms].sort((a, b) => b.listeners - a.listeners)[0]!
  const rest = rooms.filter((r) => r.id !== featured.id)

  return (
    <div>
      <MHeader title={<span className="flex items-center gap-2.5">BlackStreet Live<span className="flex items-center gap-1.5 rounded-full border border-red/40 bg-red/10 px-2 py-0.5 text-xs font-semibold text-red"><span className="size-1.5 animate-pulse rounded-full bg-red" />{rooms.length} live</span></span>}
        right={<button type="button" aria-label="Start a room" onClick={() => toast('Hosting is for verified merchants', { description: 'Finish Tier 2 verification to host rooms.' })} className="grid size-10 place-items-center rounded-full bg-gold text-on-gold active:scale-95"><Mic className="size-[18px]" /></button>} />

      <m.button type="button" onClick={() => nav(`/live/${featured.id}`)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="block w-full rounded-[18px] border border-red/25 bg-[radial-gradient(120%_120%_at_0%_0%,#e5484d2e,transparent_60%),linear-gradient(var(--color-surface),var(--color-surface))] p-4 text-left">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 rounded-full bg-red px-2.5 py-1 text-[11px] font-bold tracking-wider text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" />LIVE</span>
          <span className="text-xs text-ink-2">{featured.listeners * 4} listening</span>
          <Headphones className="ml-auto size-4 text-ink-3" />
        </div>
        <p className="mt-3 font-display text-[19px] leading-snug font-bold">{featured.title}</p>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="flex -space-x-2">{['KA', 'MV', 'ZT'].map((n) => <Avatar key={n} name={n} size={26} className="ring-2 ring-[#161313]" />)}</div>
          <span className="min-w-0 flex-1 truncate text-xs text-ink-3">{featured.group} · {featured.speakers} speaking</span>
          <span className="h-9 rounded-[10px] bg-gold px-4 text-[13px] leading-9 font-semibold text-on-gold">Join</span>
        </div>
      </m.button>

      <MSection title="Happening now">
        <div className="space-y-2.5">
          {rest.map((r) => {
            const locked = r.access !== 'open' && !joined.includes('room:' + r.id)
            return (
              <button key={r.id} type="button" onClick={() => nav(`/live/${r.id}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left active:bg-surface-2">
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3', locked ? 'text-gold' : 'text-red')}>{locked ? <Lock className="size-[18px]" /> : <Radio className="size-[18px]" />}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{r.title}</span><span className="block truncate text-xs text-ink-3">{r.group} · {locked ? (r.access === 'invite' ? 'invite only' : 'members only') : `${r.speakers} speakers`}</span></span>
                <span className="shrink-0 text-right"><span className={cn('block text-xs font-semibold', locked ? 'text-gold' : 'text-red')}>{locked ? (r.access === 'paid' ? 'Paid' : 'Invite') : 'Live'}</span><span className="block text-xs text-ink-3">{r.listeners}</span></span>
              </button>
            )
          })}
        </div>
      </MSection>

      <MSection title="Coming up">
        <div className="space-y-2.5">
          {scheduled.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-gold"><CalendarClock className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{s.title}</span><span className="block truncate text-xs text-ink-3">{s.group} · {s.when}</span></span>
              <button type="button" onClick={() => toast.success('Reminder set', { description: s.when })} className="h-8 shrink-0 rounded-[9px] border border-line-strong px-3 text-xs font-semibold">Remind me</button>
            </div>
          ))}
        </div>
      </MSection>
    </div>
  )
}

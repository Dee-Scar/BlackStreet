import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { BellOff } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type Notification } from '@/store/app'
import { MHeader } from '@/components/mobile'
import { noteIcon } from '@/pages/notifications/noteIcon'
import { ago, cn, fmtTime } from '@/lib/utils'

type F = 'all' | 'escrow' | 'wallet' | 'social'
const GROUP: Record<F, Notification['kind'][] | null> = {
  all: null, escrow: ['escrow', 'warn', 'success'], wallet: ['success', 'info', 'agent', 'security'], social: ['message', 'community'],
}
const when = (t: number) => (Date.now() - t < 3600_000 ? ago(t) : new Date(t).toDateString() === new Date().toDateString() ? fmtTime(t) : Date.now() - t < 2 * 86400_000 ? 'Yesterday' : ago(t))

export default function MNotifications() {
  useTitle('Notifications')
  const nav = useNavigate()
  const all = useApp((s) => s.notifications)
  const markRead = useApp((s) => s.markRead)
  const [f, setF] = useState<F>('all')
  const list = all.filter((n) => !GROUP[f] || GROUP[f]!.includes(n.kind))
  const fresh = list.filter((n) => !n.read)
  const earlier = list.filter((n) => n.read)

  const Row = ({ n }: { n: Notification }) => {
    const ic = noteIcon(n.kind)
    return (
      <m.button layout type="button" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
        onClick={() => { markRead(n.id); if (n.to) nav(n.to) }}
        className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left active:bg-surface-2">
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-[10px]', ic.cls)}><ic.icon className="size-[18px]" /></span>
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{n.title}</span><span className="block truncate text-xs text-ink-3">{n.body}</span></span>
        <span className="flex shrink-0 flex-col items-end gap-2"><span className="text-xs text-ink-3">{when(n.at)}</span>{!n.read && <span className="size-2 rounded-full bg-gold" />}</span>
      </m.button>
    )
  }

  return (
    <div>
      <MHeader back title="Notifications" right={fresh.length > 0 && <button type="button" onClick={() => markRead()} className="text-[13px] font-semibold text-gold">Mark all read</button>} />
      <div className="flex gap-2">
        {([['all', 'All'], ['escrow', 'Escrow'], ['wallet', 'Wallet'], ['social', 'Social']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setF(k)} className={cn('h-8 rounded-full border px-3.5 text-[13px] font-medium', f === k ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface text-ink-2')}>{l}</button>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {fresh.length > 0 && <p key="n" className="mt-4 mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3">NEW</p>}
        <div key="fresh" className="space-y-2">{fresh.map((n) => <Row key={n.id} n={n} />)}</div>
        {earlier.length > 0 && <p key="e" className="mt-4 mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3">EARLIER</p>}
        <div key="earlier" className="space-y-2">{earlier.map((n) => <Row key={n.id} n={n} />)}</div>
      </AnimatePresence>
      {list.length === 0 && <div className="flex flex-col items-center py-16 text-center"><BellOff className="size-9 text-ink-3" /><p className="mt-3 font-display font-semibold">You’re all caught up</p></div>}
    </div>
  )
}

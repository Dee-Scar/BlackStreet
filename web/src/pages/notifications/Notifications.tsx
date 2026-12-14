import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { CheckCheck, Bell, Mail, Smartphone, MessageSquare, Lock, Moon, Settings, BellOff, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp, useUnread, type Notification } from '@/store/app'
import { Button, Empty, Tabs, Toggle } from '@/components/ui'
import { ago, cn, fmtTime } from '@/lib/utils'
import { noteIcon } from './noteIcon'

type Tab = 'all' | 'orders' | 'wallet' | 'security' | 'community'
const tabOf = (n: Notification): Tab[] => {
  const t: Tab[] = ['all']
  if (n.kind === 'escrow' || (n.to ?? '').startsWith('/p2p') || (n.to ?? '').startsWith('/disputes') || n.kind === 'agent') t.push('orders')
  if ((n.to ?? '').startsWith('/wallet') || /withdraw|deposit|transfer|wallet|paid from/i.test(n.title + n.body)) t.push('wallet')
  if (n.kind === 'security' || /verification|device|sign|password|2fa/i.test(n.title)) t.push('security')
  if (n.kind === 'community' || n.kind === 'message') t.push('community')
  return t
}
const day = (t: number) => { const d = new Date(t), now = new Date(); const y = new Date(now); y.setDate(now.getDate() - 1); return d.toDateString() === now.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : 'Earlier' }
const cta = (n: Notification) => !n.to ? null : n.to.startsWith('/disputes') ? 'View case' : n.to.startsWith('/p2p') ? 'View order' : n.to.startsWith('/wallet') ? 'View receipt' : n.to.startsWith('/communities') || n.to.startsWith('/live') ? 'Open community' : n.to.startsWith('/settings') ? 'Review' : n.to.startsWith('/verification') ? 'See limits' : 'Open'

export default function Notifications() {
  const nav = useNavigate()
  const notes = useApp((s) => s.notifications)
  const markRead = useApp((s) => s.markRead)
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const unread = useUnread()
  const [tab, setTab] = useState<Tab>('all')
  const [gone, setGone] = useState<string[]>([])
  useTitle('Notifications', unread ? `${unread} unread` : 'All caught up')

  const groups = useMemo(() => {
    const l = notes.filter((n) => !gone.includes(n.id) && tabOf(n).includes(tab)).sort((a, b) => b.at - a.at)
    const g: Record<string, Notification[]> = {}
    l.forEach((n) => { (g[day(n.at)] ??= []).push(n) })
    return Object.entries(g)
  }, [notes, tab, gone])

  const channels = [
    { k: 'inapp', I: Bell, t: 'In-app', s: 'Everything, always on', locked: true },
    { k: 'p2p_email', I: Mail, t: 'Email', s: 'Orders, disputes, security' },
    { k: 'p2p_push', I: Smartphone, t: 'Push', s: 'Orders and escrow only' },
    { k: 'p2p_sms', I: MessageSquare, t: 'SMS', s: 'Security alerts only' },
  ]

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_360px] gap-6">
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 pt-4">
          <Tabs id="notetabs" className="border-0" value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All' }, { value: 'orders', label: 'Orders' }, { value: 'wallet', label: 'Wallet' }, { value: 'security', label: 'Security' }, { value: 'community', label: 'Community' }]} />
          <button disabled={!unread} onClick={() => { markRead(); toast.success('All caught up') }} className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold text-gold disabled:text-ink-3"><CheckCheck className="size-4" />Mark all read</button>
        </div>
        {groups.length === 0 ? <Empty icon={BellOff} title="Nothing here">You will see order, wallet and security alerts here as they happen.</Empty> : groups.map(([label, items]) => (
          <div key={label}>
            <p className="border-b border-line bg-surface-2/40 px-5 py-2 text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{label}</p>
            <AnimatePresence initial={false}>
              {items.map((n, i) => {
                const { icon: I, cls } = noteIcon(n.kind)
                return (
                  <m.div key={n.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0, transition: { delay: i * 0.03 } }} exit={{ opacity: 0, x: 40, height: 0 }}
                    onClick={() => { markRead(n.id); if (n.to) nav(n.to) }}
                    className={cn('group relative flex cursor-pointer gap-4 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-surface-2/60', !n.read && 'bg-gold/[0.025]')}>
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-[10px]', cls)}><I className="size-[18px]" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-4"><p className={cn('text-[15px]', n.read ? 'font-medium text-ink-2' : 'font-semibold')}>{n.title}</p>
                        <span className="flex shrink-0 items-center gap-2 text-xs text-ink-3">{label === 'Today' ? ago(n.at) : `${label === 'Yesterday' ? 'Yesterday' : new Date(n.at).toLocaleDateString(undefined, { day: '2-digit', month: 'short' })} ${fmtTime(n.at)}`}{!n.read && <span className="size-2 rounded-full bg-gold" />}</span></div>
                      <p className="mt-0.5 text-[13px] text-ink-2">{n.body}</p>
                      {cta(n) && <p className="mt-1.5 text-xs font-semibold text-gold">{cta(n)}</p>}
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); setGone((g) => [...g, n.id]) }} aria-label="Dismiss" className="absolute top-3 right-3 rounded p-1 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-surface-3 hover:text-ink"><X className="size-3.5" /></button>
                  </m.div>
                )
              })}
            </AnimatePresence>
          </div>
        ))}
      </section>
      <div className="space-y-5">
        <section className="card overflow-hidden">
          <header className="border-b border-line px-5 py-4"><p className="font-display text-[17px] font-semibold">How you get alerted</p><p className="text-[13px] text-ink-3">Order and security alerts always go to email</p></header>
          <div className="space-y-4 p-5">
            {channels.map((c) => (
              <div key={c.k} className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-[8px] bg-surface-3 text-ink-2"><c.I className="size-4" /></span>
                <div className="flex-1"><p className="text-sm font-semibold">{c.t}</p><p className="text-xs text-ink-3">{c.s}</p></div>
                {c.locked ? <Lock className="size-4 text-ink-3" /> : <Toggle on={!!prefs[c.k]} onChange={(v) => { setPref(c.k, v); toast(`${c.t} alerts ${v ? 'on' : 'off'}`) }} label={c.t} />}
              </div>
            ))}
          </div>
        </section>
        <section className="card flex gap-4 p-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-[8px] bg-blue-soft text-blue"><Moon className="size-4" /></span>
          <div className="flex-1"><p className="font-semibold">Quiet hours are {prefs.quiet ? 'on' : 'off'}</p><p className="mt-0.5 text-[13px] text-ink-2">{prefs.quiet ? 'Push is muted 22:00 – 07:00. Security alerts and active order deadlines still come through.' : 'Push alerts arrive at any time of day.'}</p></div>
          <Toggle on={!!prefs.quiet} onChange={(v) => setPref('quiet', v)} label="Quiet hours" />
        </section>
        <Button block variant="ghost" icon={Settings} to="/settings/notifications">All notification settings</Button>
      </div>
    </div>
  )
}

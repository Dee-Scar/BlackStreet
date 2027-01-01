import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  Users, UserPlus, Activity, MessageSquare, FileText, Flag, LifeBuoy, Megaphone, Search, ShieldAlert, ShieldCheck, Send, RefreshCw,
  Trash2, Check, X, ExternalLink, Bell, ArrowLeft, LayoutDashboard, CircleSlash, Undo2, Lock, KeyRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { collection, limit, limitToLast, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { LIVE } from '@/lib/env'
import { adminApi, type AdminUser, type Announcement, type Report, type SupportChat } from '@/lib/admin'
import { errMsg } from '@/lib/api'
import { useLive } from '@/store/liveState'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { useIsMobile } from '@/lib/device'
import { communityById } from '@/data/social'
import { MHeader } from '@/components/mobile'
import { CountBadge } from '@/components/CountBadge'
import { Avatar, Badge, Button, Empty, Field, Modal, Select, Textarea } from '@/components/ui'
import { cn, fmtDate } from '@/lib/utils'
import { AdminLockGate, AdminLockSettings } from '@/components/admin/AdminLock'
import { useAdminLock, lockNow } from '@/lib/adminLock'

type Tab = 'overview' | 'users' | 'announce' | 'moderation' | 'support'
const DAY = 86_400_000

const rel = (t: number) => {
  if (!t) return 'never'
  const d = Date.now() - t
  if (d < 60_000) return 'just now'
  if (d < 3_600_000) return `${Math.floor(d / 60_000)}m ago`
  if (d < DAY) return `${Math.floor(d / 3_600_000)}h ago`
  if (d < 7 * DAY) return `${Math.floor(d / DAY)}d ago`
  return fmtDate(t)
}
const hhmm = (t: number) => new Date(t).toTimeString().slice(0, 5)

/* ───────────────────────── shared data ───────────────────────── */

function useUsers() {
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setBusy(true)
    try { setUsers(await adminApi.users()) } catch (e) { toast.error('Could not load members', { description: errMsg(e) }); setUsers((u) => u ?? []) }
    setBusy(false)
  }, [])
  useEffect(() => { void load() }, [load])
  return { users, busy, reload: load, patch: (uid: string, p: Partial<AdminUser>) => setUsers((l) => l?.map((u) => (u.uid === uid ? { ...u, ...p } : u)) ?? l) }
}

function useSupportChats() {
  const [chats, setChats] = useState<SupportChat[]>([])
  useEffect(() => onSnapshot(query(collection(db, 'support'), orderBy('lastAt', 'desc'), limit(200)), (s) => {
    setChats(s.docs.map((d) => ({ ...(d.data() as Omit<SupportChat, 'uid'>), uid: d.id })))
  }, (e) => console.warn('[admin] support listener', e)), [])
  return chats
}

function useOpenReports() {
  const [n, setN] = useState(0)
  useEffect(() => onSnapshot(query(collection(db, 'reports'), orderBy('at', 'desc'), limit(300)), (s) => {
    setN(s.docs.filter((d) => d.get('status') === 'open').length)
  }, () => undefined), [])
  return n
}

/* ───────────────────────── page ───────────────────────── */

export default function Admin() {
  const isAdmin = useLive((s) => s.isAdmin)
  const ready = useLive((s) => s.ready)
  const mobile = useIsMobile()
  useTitle('Admin', 'Members, announcements, moderation and support')
  if (!LIVE) return <Gate mobile={mobile} text="The admin area works with the live backend only." />
  if (!ready) return <Gate mobile={mobile} text="Checking your access…" />
  if (!isAdmin) return <Gate mobile={mobile} text="Only BlackStreet admins can open this page. Ask the project owner to add your account to the admins list in the Firebase console." />
  return <Locked mobile={mobile} />
}

function Locked({ mobile }: { mobile: boolean }) {
  const unlocked = useAdminLock((s) => s.unlocked)
  return (
    <>
      {mobile && !unlocked && <MHeader back="/profile" title="Admin" />}
      <AdminLockGate><AdminHome mobile={mobile} /></AdminLockGate>
    </>
  )
}

function Gate({ text, mobile }: { text: string; mobile: boolean }) {
  return (
    <div>
      {mobile && <MHeader back="/profile" title="Admin" />}
      <div className="card"><Empty icon={ShieldAlert} title="Admins only" action={<Button to="/home" variant="secondary">Back to home</Button>}>{text}</Empty></div>
    </div>
  )
}

function AdminHome({ mobile }: { mobile: boolean }) {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'overview'
  const setTab = (t: Tab) => setParams((p) => { p.set('tab', t); return p }, { replace: true })
  const data = useUsers()
  const chats = useSupportChats()
  const openReports = useOpenReports()
  const waiting = chats.filter((c) => c.unreadStaff > 0).length
  const [notifyTo, setNotifyTo] = useState<AdminUser | null>(null)
  const [lockOpen, setLockOpen] = useState(false)

  const tabs: { v: Tab; l: string; I: typeof Users; n?: number }[] = [
    { v: 'overview', l: 'Overview', I: LayoutDashboard },
    { v: 'users', l: 'Users', I: Users },
    { v: 'announce', l: 'Announcements', I: Megaphone },
    { v: 'moderation', l: 'Moderation', I: Flag, n: openReports },
    { v: 'support', l: 'Support', I: LifeBuoy, n: waiting },
  ]

  return (
    <div className={cn(!mobile && 'space-y-5')}>
      <AdminLockSettings open={lockOpen} onClose={() => setLockOpen(false)} />
      {mobile ? <MHeader back="/profile" title="Admin" right={<div className="flex gap-1.5"><button type="button" aria-label="Admin lock settings" onClick={() => setLockOpen(true)} className="grid size-10 place-items-center rounded-full border border-line-strong text-ink-2"><KeyRound className="size-[18px]" /></button><button type="button" aria-label="Lock admin" onClick={lockNow} className="grid size-10 place-items-center rounded-full border border-gold/50 text-gold"><Lock className="size-[18px]" /></button></div>} /> : (
        <div className="flex items-end justify-between">
          <div>
            <Badge tone="gold" icon={ShieldCheck} className="text-[10px] tracking-[0.14em] uppercase">Admin</Badge>
            <h1 className="mt-2 font-display text-[28px] font-bold tracking-[-0.02em]">BlackStreet admin</h1>
            <p className="text-sm text-ink-3">Members, announcements, moderation and support. Everything here is checked by the database security rules.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" icon={RefreshCw} loading={data.busy} onClick={() => void data.reload()}>Refresh</Button>
            <Button variant="secondary" icon={KeyRound} onClick={() => setLockOpen(true)}>Lock settings</Button>
            <Button variant="outline" icon={Lock} onClick={lockNow}>Lock</Button>
          </div>
        </div>
      )}

      <div className={cn('-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1', mobile && 'mb-4')}>
        {tabs.map((t) => (
          <button key={t.v} type="button" onClick={() => setTab(t.v)}
            className={cn('relative flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-colors', tab === t.v ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line bg-surface text-ink-2 hover:text-ink')}>
            <t.I className="size-4" />{t.l}
            {!!t.n && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red px-1 text-[10px] font-bold text-white">{t.n > 99 ? '99+' : t.n}</span>}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <m.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {tab === 'overview' && <Overview users={data.users} openReports={openReports} waiting={waiting} chats={chats.length} go={setTab} />}
          {tab === 'users' && <UsersTab {...data} onNotify={(u) => { setNotifyTo(u); setTab('announce') }} />}
          {tab === 'announce' && <Announce users={data.users} preset={notifyTo} clearPreset={() => setNotifyTo(null)} />}
          {tab === 'moderation' && <Moderation users={data.users} patch={data.patch} />}
          {tab === 'support' && <Support chats={chats} mobile={mobile} />}
        </m.div>
      </AnimatePresence>
    </div>
  )
}

/* ───────────────────────── overview ───────────────────────── */

function Stat({ I, label, value, sub, tone = 'text-gold', onClick }: { I: typeof Users; label: string; value: string | number; sub?: string; tone?: string; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div'
  return (
    <C type={onClick ? 'button' : undefined} onClick={onClick} className={cn('card p-4 text-left', onClick && 'transition-colors hover:border-line-strong')}>
      <div className="flex items-center justify-between text-[13px] text-ink-2">{label}<I className={cn('size-4', tone)} /></div>
      <p className="mt-3 font-display text-[28px] leading-none font-bold num">{value}</p>
      {sub && <p className="mt-2 text-xs text-ink-3">{sub}</p>}
    </C>
  )
}

function Overview({ users, openReports, waiting, chats, go }: { users: AdminUser[] | null; openReports: number; waiting: number; chats: number; go: (t: Tab) => void }) {
  const [counts, setCounts] = useState<{ messages: number; posts: number } | null>(null)
  useEffect(() => { void adminApi.stats().then(setCounts).catch(() => setCounts({ messages: 0, posts: 0 })) }, [])
  const now = Date.now()
  const list = users ?? []
  const newWeek = list.filter((u) => now - u.createdAt < 7 * DAY).length
  const active1 = list.filter((u) => now - u.lastSeen < DAY).length
  const active7 = list.filter((u) => now - u.lastSeen < 7 * DAY).length
  const suspended = list.filter((u) => u.suspended).length
  const days = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0)
    return Array.from({ length: 14 }, (_, i) => {
      const from = start.getTime() - (13 - i) * DAY
      return { day: from, n: list.filter((u) => u.createdAt >= from && u.createdAt < from + DAY).length }
    })
  }, [list])
  const dash = users === null ? '…' : undefined

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat I={Users} label="Members" value={dash ?? list.length} sub={suspended ? `${suspended} suspended` : 'All active'} onClick={() => go('users')} />
        <Stat I={UserPlus} label="New this week" value={dash ?? newWeek} sub="Sign-ups, last 7 days" tone="text-green" />
        <Stat I={Activity} label="Active today" value={dash ?? active1} sub={`${active7} active this week`} tone="text-green" />
        <Stat I={MessageSquare} label="Messages sent" value={counts?.messages ?? '…'} sub="Member and support chats" />
        <Stat I={FileText} label="Community posts" value={counts?.posts ?? '…'} sub="All communities" />
        <Stat I={Flag} label="Open reports" value={openReports} sub={openReports ? 'Waiting for review' : 'Nothing to review'} tone={openReports ? 'text-red' : 'text-ink-3'} onClick={() => go('moderation')} />
        <Stat I={LifeBuoy} label="Support waiting" value={waiting} sub={`${chats} conversation${chats === 1 ? '' : 's'} in total`} tone={waiting ? 'text-red' : 'text-ink-3'} onClick={() => go('support')} />
        <Stat I={Megaphone} label="Announcements" value="Send" sub="Notify everyone or one member" onClick={() => go('announce')} />
      </div>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_320px]">
        <section className="card p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display text-[16px] font-semibold">Sign-ups per day</h3>
            <p className="text-xs text-ink-3">Last 14 days · {days.reduce((a, d) => a + d.n, 0)} total</p>
          </div>
          <SignupChart days={days} />
        </section>
        <section className="card p-5">
          <h3 className="font-display text-[16px] font-semibold">Newest members</h3>
          <div className="mt-3 divide-y divide-line">
            {list.slice(0, 6).map((u) => (
              <div key={u.uid} className="flex items-center gap-3 py-2.5">
                <Avatar name={u.name || u.email} size={32} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{u.name || 'No name yet'}</p><p className="truncate text-xs text-ink-3">{u.handle || u.email}</p></div>
                <span className="shrink-0 text-xs text-ink-3">{rel(u.createdAt)}</span>
              </div>
            ))}
            {users !== null && !list.length && <p className="py-6 text-center text-sm text-ink-3">No members yet.</p>}
          </div>
        </section>
      </div>
    </div>
  )
}

/** Single-series bar chart: one hue, thin bars with rounded tops, hover tooltip, label on the peak only. */
function SignupChart({ days }: { days: { day: number; n: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...days.map((d) => d.n))
  const peak = days.reduce((b, d, i) => (d.n > days[b]!.n ? i : b), 0)
  const label = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  const summary = days.map((d) => `${label(d.day)}: ${d.n}`).join(', ')
  return (
    <figure className="mt-4" aria-label={`Sign-ups per day. ${summary}`}>
      <div className="relative h-[180px]">
        {/* recessive gridlines */}
        {[0, 0.5, 1].map((g) => (
          <div key={g} className="absolute inset-x-0 border-t border-line/70" style={{ bottom: `${g * 100}%` }}>
            <span className="absolute -top-2.5 -left-0 bg-surface pr-1 text-[10px] text-ink-3 num">{Math.round(max * g)}</span>
          </div>
        ))}
        <div className="absolute inset-0 left-6 flex items-end gap-[2px]">
          {days.map((d, i) => (
            <div key={d.day} className="group relative flex h-full flex-1 cursor-default items-end justify-center" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onTouchStart={() => setHover(i)}>
              <m.div initial={{ height: 0 }} animate={{ height: `${(d.n / max) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.02, ease: [0.16, 1, 0.3, 1] }}
                className={cn('w-full max-w-[22px] rounded-t-[4px] bg-gold', hover !== null && hover !== i && 'opacity-45', d.n === 0 && 'min-h-[2px] bg-line-strong')} />
              {i === peak && d.n > 0 && hover === null && <span className="absolute text-[11px] font-semibold text-ink num" style={{ bottom: `calc(${(d.n / max) * 100}% + 4px)` }}>{d.n}</span>}
              {hover === i && (
                <div className="pointer-events-none absolute z-10 rounded-[8px] border border-line-strong bg-surface-2 px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg" style={{ bottom: `calc(${(d.n / max) * 100}% + 8px)` }}>
                  <p className="text-ink-3">{label(d.day)}</p><p className="font-semibold text-ink num">{d.n} sign-up{d.n === 1 ? '' : 's'}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 ml-6 flex justify-between text-[10px] text-ink-3">
        <span>{label(days[0]!.day)}</span><span>{label(days[7]!.day)}</span><span>Today</span>
      </div>
    </figure>
  )
}

/* ───────────────────────── users ───────────────────────── */

function UsersTab({ users, busy, reload, patch, onNotify }: ReturnType<typeof useUsers> & { onNotify: (u: AdminUser) => void }) {
  const me = useLive((s) => s.uid)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'All' | 'Active' | 'Suspended' | 'Admins'>('All')
  const [target, setTarget] = useState<AdminUser | null>(null)
  const list = (users ?? []).filter((u) => {
    const s = q.trim().toLowerCase()
    const hit = !s || [u.name, u.handle, u.email, u.phone].some((v) => v?.toLowerCase().includes(s))
    const f = filter === 'All' || (filter === 'Suspended' ? u.suspended : filter === 'Admins' ? u.admin : !u.suspended)
    return hit && f
  })
  const reinstate = async (u: AdminUser) => {
    try { await adminApi.reinstate(u.uid); patch(u.uid, { suspended: false, suspendReason: '' }); toast.success(`${u.name || u.email} reinstated`) } catch (e) { toast.error('Not changed', { description: errMsg(e) }) }
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[220px] flex-1"><Field icon={Search} placeholder="Search name, @handle, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={filter} onChange={setFilter} options={['All', 'Active', 'Suspended', 'Admins'] as const} />
        <Button variant="secondary" size="icon" aria-label="Refresh" onClick={() => void reload()}><RefreshCw className={cn('size-4', busy && 'animate-spin')} /></Button>
      </div>
      <p className="text-xs text-ink-3">{users === null ? 'Loading members…' : `${list.length} of ${users.length} member${users.length === 1 ? '' : 's'}`}</p>
      <div className="card divide-y divide-line overflow-hidden">
        {list.map((u) => (
          <div key={u.uid} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
            <Avatar name={u.name || u.email} size={38} />
            <div className="min-w-[160px] flex-1">
              <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">{u.name || 'No name yet'}
                {u.admin && <Badge tone="gold">Admin</Badge>}{u.suspended && <Badge tone="red">Suspended</Badge>}{u.uid === me && <Badge>You</Badge>}
              </p>
              <p className="truncate text-xs text-ink-3">{[u.handle, u.email, u.phone].filter(Boolean).join(' · ')}</p>
              {u.suspended && u.suspendReason && <p className="text-xs text-red/90">Reason: {u.suspendReason}</p>}
            </div>
            <div className="text-right text-xs text-ink-3"><p>Joined {u.createdAt ? fmtDate(u.createdAt) : '—'}</p><p>Seen {rel(u.lastSeen)}</p></div>
            <div className="flex gap-1.5">
              <Button size="sm" variant="secondary" icon={Bell} onClick={() => onNotify(u)}>Notify</Button>
              {u.uid !== me && !u.admin && (u.suspended
                ? <Button size="sm" variant="outline" icon={Undo2} onClick={() => void reinstate(u)}>Reinstate</Button>
                : <Button size="sm" variant="ghost" icon={CircleSlash} className="text-red" onClick={() => setTarget(u)}>Suspend</Button>)}
            </div>
          </div>
        ))}
        {users !== null && !list.length && <Empty icon={Users} title="No members match">Try a different search or filter.</Empty>}
      </div>
      <SuspendModal user={target} onClose={() => setTarget(null)} onDone={(uid, reason) => patch(uid, { suspended: true, suspendReason: reason })} />
    </div>
  )
}

function SuspendModal({ user, onClose, onDone }: { user: AdminUser | null; onClose: () => void; onDone: (uid: string, reason: string) => void }) {
  const [reason, setReason] = useState('Breach of community rules')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (user) setReason('Breach of community rules') }, [user])
  const go = async () => {
    if (!user) return
    setBusy(true)
    try { await adminApi.suspend(user.uid, reason); onDone(user.uid, reason); toast.success(`${user.name || user.email} suspended`); onClose() } catch (e) { toast.error('Not suspended', { description: errMsg(e) }) }
    setBusy(false)
  }
  return (
    <Modal open={!!user} onClose={onClose} width={460}>
      <h3 className="font-display text-lg font-bold">Suspend {user?.name || user?.email}?</h3>
      <p className="mt-1 text-sm text-ink-2">They can still sign in, read and message support, but can’t post, report or message other members until you reinstate them.</p>
      <div className="mt-4"><Field label="Reason (shown to them)" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} /></div>
      <div className="mt-5 flex justify-end gap-2.5"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="destructive" icon={CircleSlash} loading={busy} disabled={!reason.trim()} onClick={go}>Suspend</Button></div>
    </Modal>
  )
}

/* ───────────────────────── announcements ───────────────────────── */

const KINDS = ['info', 'success', 'warn', 'security', 'community'] as const
const KIND_LABEL: Record<(typeof KINDS)[number], string> = { info: 'Update', success: 'Good news', warn: 'Heads-up', security: 'Security', community: 'Community' }
const LINKS = [['', 'No link'], ['/home', 'Home'], ['/communities', 'Communities'], ['/marketplace', 'Market'], ['/wallet', 'Wallet'], ['/messages?t=support', 'Support chat'], ['/settings/security', 'Security settings']] as const

function Announce({ users, preset, clearPreset }: { users: AdminUser[] | null; preset: AdminUser | null; clearPreset: () => void }) {
  const [audience, setAudience] = useState<'Everyone' | 'One member'>(preset ? 'One member' : 'Everyone')
  const [handle, setHandle] = useState(preset?.handle ?? '')
  const [kind, setKind] = useState<(typeof KINDS)[number]>('info')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [to, setTo] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<Announcement[] | null>(null)
  const loadHistory = useCallback(() => { void adminApi.announcements().then(setHistory).catch(() => setHistory([])) }, [])
  useEffect(loadHistory, [loadHistory])
  useEffect(() => { if (preset) { setAudience('One member'); setHandle(preset.handle) } }, [preset])

  const everyone = (users ?? []).filter((u) => !u.suspended)
  const count = audience === 'Everyone' ? everyone.length : 1
  const ok = title.trim().length >= 3 && body.trim().length >= 3 && (audience === 'Everyone' ? everyone.length > 0 : /^@?[a-z0-9._]{3,20}$/i.test(handle.trim()))

  const send = async () => {
    setBusy(true)
    try {
      let uids: string[]
      let label: string
      if (audience === 'Everyone') { uids = everyone.map((u) => u.uid); label = 'Everyone' }
      else {
        const uid = await adminApi.findHandle(handle)
        if (!uid) { toast.error('No member with that @handle'); setBusy(false); setConfirm(false); return }
        uids = [uid]; label = '@' + handle.trim().replace(/^@/, '').toLowerCase()
      }
      await adminApi.announce({ title: title.trim(), body: body.trim(), to: to || undefined, kind }, uids, label)
      toast.success('Announcement sent', { description: `${uids.length} member${uids.length === 1 ? '' : 's'} notified.` })
      setTitle(''); setBody(''); setTo(''); setConfirm(false); clearPreset(); loadHistory()
    } catch (e) { toast.error('Not sent', { description: errMsg(e) }) }
    setBusy(false)
  }

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_340px]">
      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          {(['Everyone', 'One member'] as const).map((a) => (
            <button key={a} type="button" onClick={() => setAudience(a)} className={cn('h-9 rounded-full border px-4 text-[13px] font-semibold', audience === a ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line text-ink-2')}>{a}{a === 'Everyone' && users ? ` (${everyone.length})` : ''}</button>
          ))}
        </div>
        {audience === 'One member' && <Field label="Member @handle" placeholder="@handle" value={handle} onChange={(e) => setHandle(e.target.value)} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Type" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink-2">Opens</p>
            <select value={to} onChange={(e) => setTo(e.target.value)} className="h-11 w-full rounded-[10px] border border-line-strong bg-surface-2 px-3 text-sm">
              {LINKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        <Field label="Title" maxLength={80} placeholder="e.g. New community: Abuja Traders" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea label="Message" maxLength={500} rows={4} placeholder="What do members need to know?" value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="text-right text-[11px] text-ink-3">{body.length}/500</p>
        <div className="flex justify-end"><Button icon={Send} disabled={!ok} onClick={() => setConfirm(true)}>Review & send</Button></div>
      </section>

      <div className="space-y-4">
        <section className="card p-5">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">Preview</p>
          <div className="mt-3 flex gap-3 rounded-[12px] border border-line bg-surface-2 p-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold"><Megaphone className="size-4" /></span>
            <div className="min-w-0"><p className="text-sm font-semibold">{title || 'Your title'}</p><p className="mt-0.5 text-[13px] text-ink-2">{body || 'Your message appears here, in every recipient’s notifications.'}</p><p className="mt-1 text-[11px] text-ink-3">{KIND_LABEL[kind]} · just now</p></div>
          </div>
        </section>
        <section className="card p-5">
          <div className="flex items-center justify-between"><h3 className="font-display text-[15px] font-semibold">Sent</h3><button type="button" aria-label="Refresh" onClick={loadHistory} className="text-ink-3 hover:text-ink"><RefreshCw className="size-4" /></button></div>
          <div className="mt-2 divide-y divide-line">
            {(history ?? []).map((a) => (
              <div key={a.id} className="py-2.5"><p className="truncate text-sm font-medium">{a.title}</p><p className="text-xs text-ink-3">{a.audience} · {a.count} notified · {rel(a.at)}</p></div>
            ))}
            {history !== null && !history.length && <p className="py-4 text-center text-sm text-ink-3">Nothing sent yet.</p>}
          </div>
        </section>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} width={440}>
        <h3 className="font-display text-lg font-bold">Send to {audience === 'Everyone' ? `${count} member${count === 1 ? '' : 's'}` : handle}?</h3>
        <p className="mt-1 text-sm text-ink-2">It lands in their notifications right away, with a red count on the bell. You can’t unsend it.</p>
        <div className="mt-5 flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button><Button icon={Send} loading={busy} onClick={send}>Send now</Button></div>
      </Modal>
    </div>
  )
}

/* ───────────────────────── moderation ───────────────────────── */

function Moderation({ users, patch }: { users: AdminUser[] | null; patch: (uid: string, p: Partial<AdminUser>) => void }) {
  const [status, setStatus] = useState<'open' | 'closed'>('open')
  const [list, setList] = useState<Report[] | null>(null)
  const [suspendUser, setSuspendUser] = useState<AdminUser | null>(null)
  const load = useCallback(() => { setList(null); void adminApi.reports(status).then(setList).catch((e) => { toast.error('Could not load reports', { description: errMsg(e) }); setList([]) }) }, [status])
  useEffect(load, [load])
  const act = async (r: Report, what: 'remove' | 'dismiss') => {
    try {
      if (what === 'remove' && r.pid) await adminApi.removePost(r.cid, r.pid).catch(() => undefined)
      await adminApi.resolve(r.id, what === 'remove' ? 'removed' : 'dismissed')
      setList((l) => l?.filter((x) => x.id !== r.id) ?? l)
      toast.success(what === 'remove' ? 'Post removed and report closed' : 'Report dismissed')
    } catch (e) { toast.error('Not done', { description: errMsg(e) }) }
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        {(['open', 'closed'] as const).map((s) => (
          <button key={s} type="button" onClick={() => setStatus(s)} className={cn('h-9 rounded-full border px-4 text-[13px] font-semibold', status === s ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line text-ink-2')}>{s === 'open' ? 'Open' : 'Resolved'}</button>
        ))}
        <button type="button" aria-label="Refresh" onClick={load} className="ml-auto grid size-9 place-items-center rounded-full border border-line text-ink-3 hover:text-ink"><RefreshCw className="size-4" /></button>
      </div>
      {list === null && <p className="py-8 text-center text-sm text-ink-3">Loading reports…</p>}
      {list !== null && !list.length && <div className="card"><Empty icon={Check} title={status === 'open' ? 'No open reports' : 'Nothing resolved yet'}>{status === 'open' ? 'When members report a post or community, it shows up here.' : 'Reports you remove or dismiss are kept here.'}</Empty></div>}
      {list?.map((r) => {
        const c = communityById(r.cid)
        const author = users?.find((u) => u.uid === r.authorId)
        return (
          <article key={r.id} className="card p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
              <Badge tone={r.kind === 'post' ? 'amber' : 'blue'}>{r.kind === 'post' ? 'Post' : 'Community'}</Badge>
              <span>in <Link to={`/communities/${r.cid}`} className="font-medium text-ink hover:text-gold">{c?.name ?? r.cid}</Link></span>
              <span>· reported by {r.byName || 'a member'} · {rel(r.at)}</span>
              {r.status !== 'open' && <Badge tone={r.status === 'removed' ? 'red' : 'neutral'}>{r.status === 'removed' ? 'Removed' : 'Dismissed'}</Badge>}
            </div>
            <p className="mt-2 text-sm font-semibold text-red/90">{r.reason || 'No reason given'}</p>
            {r.excerpt && <p className="mt-2 rounded-[10px] bg-surface-2 p-3 text-[13px] whitespace-pre-line text-ink-2">{r.kind === 'post' && r.authorName ? <span className="font-semibold text-ink">{r.authorName}: </span> : null}{r.excerpt}</p>}
            {r.status === 'open' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={ExternalLink} to={`/communities/${r.cid}`}>Open community</Button>
                {r.kind === 'post' && r.pid && <Button size="sm" variant="destructive" icon={Trash2} onClick={() => void act(r, 'remove')}>Remove post</Button>}
                {author && !author.suspended && !author.admin && <Button size="sm" variant="ghost" icon={CircleSlash} className="text-red" onClick={() => setSuspendUser(author)}>Suspend {author.name.split(' ')[0] || 'author'}</Button>}
                <Button size="sm" variant="ghost" icon={X} onClick={() => void act(r, 'dismiss')}>Dismiss</Button>
              </div>
            )}
          </article>
        )
      })}
      <SuspendModal user={suspendUser} onClose={() => setSuspendUser(null)} onDone={(uid, reason) => patch(uid, { suspended: true, suspendReason: reason })} />
    </div>
  )
}

/* ───────────────────────── support ───────────────────────── */

function Support({ chats, mobile }: { chats: SupportChat[]; mobile: boolean }) {
  const [open, setOpen] = useState<string | null>(null)
  const [show, setShow] = useState<'open' | 'closed'>('open')
  const list = chats.filter((c) => (show === 'open' ? c.status !== 'closed' : c.status === 'closed'))
  const cur = chats.find((c) => c.uid === open) ?? null
  const inbox = (
    <section className="card overflow-hidden">
      <div className="flex gap-2 border-b border-line p-3">
        {(['open', 'closed'] as const).map((s) => (
          <button key={s} type="button" onClick={() => setShow(s)} className={cn('h-8 rounded-full border px-3.5 text-xs font-semibold', show === s ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line text-ink-2')}>{s === 'open' ? 'Open' : 'Closed'}</button>
        ))}
      </div>
      <div className="max-h-[560px] divide-y divide-line overflow-y-auto">
        {list.map((c) => (
          <button key={c.uid} type="button" onClick={() => setOpen(c.uid)} className={cn('flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2', open === c.uid && 'bg-gold/[0.06]')}>
            <span className="relative"><Avatar name={c.name} size={36} /><CountBadge n={c.unreadStaff} /></span>
            <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold">{c.name}</span><span className="shrink-0 text-[11px] text-ink-3">{rel(c.lastAt)}</span></span>
              <span className={cn('block truncate text-xs', c.unreadStaff ? 'font-medium text-ink' : 'text-ink-3')}>{c.lastFrom === 'staff' ? 'You: ' : ''}{c.lastText}</span></span>
          </button>
        ))}
        {!list.length && <Empty icon={LifeBuoy} title={show === 'open' ? 'No open conversations' : 'No closed conversations'}>Members reach you from Messages → BlackStreet Support.</Empty>}
      </div>
    </section>
  )
  if (mobile) return cur ? <SupportChatView chat={cur} onBack={() => setOpen(null)} /> : inbox
  return (
    <div className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)]">
      {inbox}
      {cur ? <SupportChatView chat={cur} /> : <div className="card grid place-items-center"><Empty icon={MessageSquare} title="Pick a conversation">Replies go straight to the member’s Support chat, with a red count on their Messages.</Empty></div>}
    </div>
  )
}

function SupportChatView({ chat, onBack }: { chat: SupportChat; onBack?: () => void }) {
  const [msgs, setMsgs] = useState<{ id: string; from: 'user' | 'staff'; text: string; at: number }[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const admin = useApp((s) => s.user.first)
  useEffect(() => onSnapshot(query(collection(db, 'support', chat.uid, 'messages'), orderBy('at', 'asc'), limitToLast(300)), (s) => {
    setMsgs(s.docs.map((d) => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, from: x.from, text: x.text ?? '', at: x.at?.toMillis?.() ?? Date.now() } }))
  }, (e) => console.warn('[admin] support messages', e)), [chat.uid])
  useEffect(() => { if (chat.unreadStaff) void adminApi.markSupportRead(chat.uid) }, [chat.uid, chat.unreadStaff])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])
  const send = async () => {
    const t = text.trim()
    if (!t) return
    setBusy(true); setText('')
    try { await adminApi.sendSupport(chat.uid, t) } catch (e) { setText(t); toast.error('Not sent', { description: errMsg(e) }) }
    setBusy(false)
  }
  const toggle = async () => {
    try { await adminApi.setSupportStatus(chat.uid, chat.status === 'closed' ? 'open' : 'closed'); toast.success(chat.status === 'closed' ? 'Conversation reopened' : 'Conversation closed') } catch (e) { toast.error('Not changed', { description: errMsg(e) }) }
  }
  return (
    <section className="card flex h-[640px] max-h-[calc(100dvh-180px)] flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        {onBack && <button type="button" aria-label="Back" onClick={onBack} className="text-ink-2"><ArrowLeft className="size-5" /></button>}
        <Avatar name={chat.name} size={36} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{chat.name}</p><p className="truncate text-xs text-ink-3">{chat.handle || 'Member'} · {chat.status === 'closed' ? 'Closed' : 'Open'}</p></div>
        <Button size="sm" variant="secondary" icon={chat.status === 'closed' ? Undo2 : Check} onClick={() => void toggle()}>{chat.status === 'closed' ? 'Reopen' : 'Close'}</Button>
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {msgs.map((x) => (
          <div key={x.id} className={cn('flex', x.from === 'staff' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[78%] rounded-[14px] px-3.5 py-2 text-sm', x.from === 'staff' ? 'rounded-br-[4px] bg-gold text-on-gold' : 'rounded-bl-[4px] bg-surface-2 text-ink')}>
              <p className="whitespace-pre-line">{x.text}</p><p className={cn('mt-0.5 text-[10px]', x.from === 'staff' ? 'text-on-gold/70' : 'text-ink-3')}>{hhmm(x.at)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send() }} className="flex items-end gap-2 border-t border-line p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} rows={1} maxLength={2000}
          placeholder={`Reply as BlackStreet Support${admin ? ` (${admin})` : ''}…`} className="max-h-32 min-h-11 flex-1 resize-none rounded-[12px] border border-line-strong bg-surface-2 px-3.5 py-2.5 text-sm outline-none focus:border-gold/60" />
        <Button type="submit" icon={Send} loading={busy} disabled={!text.trim()}>Send</Button>
      </form>
    </section>
  )
}

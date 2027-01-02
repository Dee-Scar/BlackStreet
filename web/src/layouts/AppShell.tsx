import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useOutlet, useLocation, useNavigate, Navigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  Home, Wallet, Store, ShieldCheck, Handshake, ArrowLeftRight, Bitcoin, Users, Radio, MessageSquare, Bell, CircleUser, Settings,
  Search, ChevronDown, MoreVertical, LogOut, BadgeCheck, CheckCircle2, CornerDownLeft, type LucideIcon,
} from 'lucide-react'
import { ThemeToggle } from '@/components/theme'
import { Logo } from '@/components/brand'
import { Avatar } from '@/components/ui'
import { useApp, useUnread } from '@/store/app'
import { useLive } from '@/store/liveState'
import { LIVE } from '@/lib/env'
import { useShell } from '@/store/shell'
import { cn, ago } from '@/lib/utils'
import { agents } from '@/data/agents'
import { communities } from '@/data/social'
import { sellers } from '@/data/p2p'
import { noteIcon } from '@/pages/notifications/noteIcon'
import { useMessageUnread } from '@/store/unread'
import { CountBadge } from '@/components/CountBadge'
import { SuspendedBanner } from '@/components/live/SuspendedBanner'
import { AppLockGate } from '@/components/live/AppLock'
import { ShieldCheck as AdminIcon } from 'lucide-react'
import { useIsMobile } from '@/lib/device'

const MobileShell = lazy(() => import('@/layouts/MobileShell'))

type NavItem = { to: string; label: string; icon: LucideIcon; badge?: 'msg' | 'notes'; match?: string[]; soon?: boolean }
const NAV: NavItem[] = [
  { to: '/home', label: 'Home', icon: Home, match: ['/home', '/bills', '/giftcards'] },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/marketplace', label: 'Marketplace', icon: Store, match: ['/marketplace', '/merchants'] },
  { to: '/p2p', label: 'P2P Escrow', icon: ShieldCheck, match: ['/p2p', '/disputes'], soon: true },
  { to: '/agents', label: 'Payment Agents', icon: Handshake, soon: true },
  { to: '/fx', label: 'FX Exchange', icon: ArrowLeftRight, soon: true },
  { to: '/crypto', label: 'Crypto', icon: Bitcoin },
  { to: '/communities', label: 'Communities', icon: Users },
  { to: '/live', label: 'BlackStreet Live', icon: Radio, soon: true },
  { to: '/messages', label: 'Messages', icon: MessageSquare, badge: 'msg' },
  { to: '/notifications', label: 'Notifications', icon: Bell, badge: 'notes' },
  { to: '/profile', label: 'Profile', icon: CircleUser, match: ['/profile', '/verification'] },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function Sidebar() {
  const { pathname } = useLocation()
  const unread = useUnread()
  const user = useApp((s) => s.user)
  const msgUnread = useMessageUnread()
  const isAdmin = useLive((s) => s.isAdmin)
  const [menu, setMenu] = useState(false)
  const logout = useApp((s) => s.logout)
  const nav = useNavigate()

  return (
    <aside className="sticky top-0 flex h-screen w-[264px] shrink-0 flex-col border-r border-line bg-surface">
      <div className="px-5 py-6"><Logo to="/home" /></div>
      <nav className="flex-1 overflow-y-auto px-3" data-lenis-prevent>
        <p className="px-0 pb-1.5 text-[10px] font-bold tracking-[0.16em] text-ink-3">MENU</p>
        <ul className="space-y-0.5">
          {NAV.map((n) => {
            const active = (n.match ?? [n.to]).some((p) => pathname === p || pathname.startsWith(p + '/'))
            const count = n.badge === 'msg' ? msgUnread : n.badge === 'notes' ? unread : 0
            return (
              <li key={n.to}>
                <NavLink to={n.to} className={cn('group relative flex items-center gap-3 rounded-[8px] px-3.5 py-[11px] text-[15px] transition-colors', active ? 'text-gold font-semibold' : 'text-ink-2 hover:text-ink')}>
                  {active && <m.span layoutId="nav-pill" className="absolute inset-0 rounded-[8px] bg-gold-soft" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                  {!active && <span className="absolute inset-0 rounded-[8px] bg-surface-2 opacity-0 transition-opacity group-hover:opacity-100" />}
                  <n.icon className="relative size-[19px] shrink-0 transition-transform group-hover:scale-110" strokeWidth={1.8} />
                  <span className="relative flex-1">{n.label}</span>
                  {LIVE && n.soon && <span className="relative rounded-full bg-surface-3 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-wide text-ink-3">SOON</span>}
                  {count > 0 && (
                    <m.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="relative grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1.5 text-[10px] font-bold text-on-gold num">{count}</m.span>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="px-4 pb-4 pt-3">
        {user.tier >= 2 ? (
          <Link to="/verification" className="block rounded-[12px] border border-green/70 bg-green/[0.06] p-4 transition-colors hover:bg-green/[0.1]">
            <CheckCircle2 className="size-5 text-green" />
            <p className="mt-3 font-display text-sm font-semibold">Tier {user.tier} verified</p>
            <p className="mt-1 text-xs text-ink-2">FX and crypto markets unlocked.</p>
          </Link>
        ) : (
          <Link to={user.kyc === 'review' ? '/verification/review' : '/verification'} className="group relative block overflow-hidden rounded-[12px] border border-gold/70 bg-gold/[0.06] p-4 transition-colors hover:bg-gold/[0.1]">
            <span className="border-beam absolute inset-0 rounded-[12px]" />
            <ShieldCheck className="size-5 text-gold" />
            <p className="mt-3 font-display text-sm font-semibold">{user.kyc === 'review' ? 'Verification in review' : 'Complete verification'}</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">{user.kyc === 'review' ? 'We’ll notify you as soon as it’s approved.' : 'Unlock FX and crypto marketplace access.'}</p>
          </Link>
        )}
      </div>
      <div className="relative flex items-center gap-3 border-t border-line px-4 py-4">
        <Avatar name={user.name} src={user.avatar} size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-ink-3">{user.handle}</p>
        </div>
        <button onClick={() => setMenu((v) => !v)} className="rounded-md p-1 text-ink-3 hover:bg-surface-3 hover:text-ink" aria-label="Account menu"><MoreVertical className="size-4" /></button>
        <AnimatePresence>
          {menu && (
            <Popover onClose={() => setMenu(false)} className="bottom-[64px] left-4 w-56">
              <MenuItem icon={CircleUser} onClick={() => { setMenu(false); nav('/profile') }}>Profile</MenuItem>
              <MenuItem icon={Settings} onClick={() => { setMenu(false); nav('/settings') }}>Settings</MenuItem>
              {isAdmin && <MenuItem icon={AdminIcon} onClick={() => { setMenu(false); nav('/admin') }}>Admin</MenuItem>}
              <MenuItem icon={LogOut} danger onClick={() => { logout(); nav('/login') }}>Log out</MenuItem>
            </Popover>
          )}
        </AnimatePresence>
      </div>
    </aside>
  )
}

function Popover({ children, onClose, className }: { children: React.ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    setTimeout(() => document.addEventListener('mousedown', h))
    document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [onClose])
  return (
    <m.div ref={ref} initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.18 }}
      className={cn('absolute z-50 overflow-hidden rounded-[14px] border border-line-strong bg-surface-2 p-1.5 shadow-[0_24px_60px_-12px_#000]', className)}>
      {children}
    </m.div>
  )
}

function MenuItem({ icon: I, children, onClick, danger }: { icon: LucideIcon; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={cn('flex w-full items-center gap-3 rounded-[9px] px-3 py-2.5 text-sm transition-colors hover:bg-surface-3', danger ? 'text-red' : 'text-ink')}>
      <I className="size-4" /> {children}
    </button>
  )
}

/* ─── Global search (⌘K) ─── */
function SearchBox() {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const nav = useNavigate()

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    const pages = NAV.map((n) => ({ kind: 'Page', label: n.label, sub: 'Go to page', to: n.to }))
    const all = [
      ...pages,
      ...agents.map((a) => ({ kind: 'Agent', label: a.name, sub: `${a.handle} · ${a.platforms.join(', ')}`, to: `/agents/${a.id}` })),
      ...sellers.map((s) => ({ kind: 'Merchant', label: s.name, sub: `P2P seller · ${s.completion}% completion`, to: `/p2p/sellers/${s.id}` })),
      ...communities.map((c) => ({ kind: 'Community', label: c.name, sub: `${c.category} · ${c.members.toLocaleString()} members`, to: `/communities/${c.id}` })),
    ]
    if (!t) return all.slice(0, 7)
    return all.filter((r) => (r.label + ' ' + r.sub).toLowerCase().includes(t)).slice(0, 8)
  }, [q])

  const go = (to: string) => { setOpen(false); setQ(''); input.current?.blur(); nav(to) }

  return (
    <div className="relative w-[300px]">
      <div className={cn('flex h-[46px] items-center gap-3 rounded-full border bg-surface-2/60 px-4 transition-all', open ? 'border-gold/70 shadow-[0_0_0_4px_#d5ad6214]' : 'border-line')}>
        <Search className="size-4 shrink-0 text-ink-3" />
        <input ref={input} value={q} placeholder="Search agents, merchants, communities"
          onChange={(e) => { setQ(e.target.value); setIdx(0) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)) }
            if (e.key === 'Enter' && results[idx]) go(results[idx].to)
            if (e.key === 'Escape') input.current?.blur()
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3" />
        <kbd className="hidden rounded-[5px] border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-ink-3 lg:block">Ctrl K</kbd>
      </div>
      <AnimatePresence>
        {open && (
          <m.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}
            className="absolute top-[54px] right-0 z-50 w-[420px] overflow-hidden rounded-[16px] border border-line-strong bg-surface-2 p-2 shadow-[0_30px_80px_-12px_#000]">
            {results.length === 0 && <p className="px-3 py-6 text-center text-sm text-ink-3">No results for “{q}”</p>}
            {results.map((r, i) => (
              <button key={r.kind + r.label} onMouseDown={() => go(r.to)} onMouseEnter={() => setIdx(i)}
                className={cn('flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors', i === idx ? 'bg-surface-3' : '')}>
                <Avatar name={r.label} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{r.label}</span>
                  <span className="block truncate text-xs text-ink-3">{r.sub}</span>
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-ink-3 uppercase">{r.kind}</span>
                {i === idx && <CornerDownLeft className="size-3.5 text-gold" />}
              </button>
            ))}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Topbar() {
  const { title, sub } = useShell()
  const user = useApp((s) => s.user)
  const notes = useApp((s) => s.notifications)
  const markRead = useApp((s) => s.markRead)
  const logout = useApp((s) => s.logout)
  const unread = useUnread()
  const msgUnread = useMessageUnread()
  const isAdmin = useLive((s) => s.isAdmin)
  const [bell, setBell] = useState(false)
  const [menu, setMenu] = useState(false)
  const nav = useNavigate()

  return (
    <header className="sticky top-0 z-40 flex h-[76px] items-center gap-4 border-b border-line bg-bg/80 px-7 backdrop-blur-xl">
      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait">
          <m.div key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
            <h1 className="truncate font-display text-[21px] font-semibold leading-tight">{title}</h1>
            {sub && <p className="truncate text-[13px] text-ink-3">{sub}</p>}
          </m.div>
        </AnimatePresence>
      </div>
      <SearchBox />
      <div className="relative">
        <button onClick={() => setBell((v) => !v)} className="relative grid size-10 place-items-center rounded-[10px] border border-line bg-surface-2/60 text-ink-2 transition-colors hover:text-ink hover:border-line-strong" aria-label="Notifications">
          <Bell className="size-[18px]" />
          <CountBadge n={unread} />
        </button>
        <AnimatePresence>
          {bell && (
            <Popover onClose={() => setBell(false)} className="top-12 right-0 w-[380px] p-0">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="font-display font-semibold">Notifications</p>
                <button onClick={() => markRead()} className="text-xs font-semibold text-gold">Mark all read</button>
              </div>
              <div className="max-h-[360px] overflow-y-auto p-1.5" data-lenis-prevent>
                {notes.slice(0, 6).map((n) => {
                  const { icon: I, cls } = noteIcon(n.kind)
                  return (
                    <button key={n.id} onClick={() => { markRead(n.id); setBell(false); if (n.to) nav(n.to) }} className="flex w-full gap-3 rounded-[10px] p-2.5 text-left hover:bg-surface-3">
                      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', cls)}><I className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-medium">{n.title}{!n.read && <span className="size-1.5 rounded-full bg-gold" />}</span>
                        <span className="line-clamp-2 text-xs text-ink-3">{n.body}</span>
                      </span>
                      <span className="text-[11px] text-ink-3">{ago(n.at)}</span>
                    </button>
                  )
                })}
              </div>
              <Link to="/notifications" onClick={() => setBell(false)} className="block border-t border-line py-3 text-center text-[13px] font-semibold text-gold hover:bg-surface-3">View all notifications</Link>
            </Popover>
          )}
        </AnimatePresence>
      </div>
      <ThemeToggle className="rounded-[10px] border-line bg-surface-2/60 text-ink-2 hover:text-ink hover:border-line-strong" />
      <Link to="/messages" className="relative grid size-10 place-items-center rounded-[10px] border border-line bg-surface-2/60 text-ink-2 transition-colors hover:text-ink hover:border-line-strong" aria-label="Messages">
        <MessageSquare className="size-[18px]" />
        <CountBadge n={msgUnread} />
      </Link>
      <span className="h-7 w-px bg-line" />
      <div className="relative">
        <button onClick={() => setMenu((v) => !v)} className="flex h-[42px] items-center gap-2.5 rounded-full border border-line bg-surface-2/60 pr-3.5 pl-1 transition-colors hover:border-line-strong">
          <Avatar name={user.name} src={user.avatar} size={34} />
          <span className="text-sm font-medium">{user.first}</span>
          <ChevronDown className={cn('size-4 text-ink-3 transition-transform', menu && 'rotate-180')} />
        </button>
        <AnimatePresence>
          {menu && (
            <Popover onClose={() => setMenu(false)} className="top-12 right-0 w-64">
              <div className="flex items-center gap-3 px-3 py-3">
                <Avatar name={user.name} src={user.avatar} size={38} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold">{user.name}{user.tier >= 2 && <BadgeCheck className="size-4 text-gold" />}</p>
                  <p className="truncate text-xs text-ink-3">{user.email}</p>
                </div>
              </div>
              <div className="my-1 h-px bg-line" />
              <MenuItem icon={CircleUser} onClick={() => { setMenu(false); nav('/profile') }}>Profile</MenuItem>
              <MenuItem icon={Wallet} onClick={() => { setMenu(false); nav('/wallet') }}>Wallet</MenuItem>
              <MenuItem icon={Settings} onClick={() => { setMenu(false); nav('/settings') }}>Settings</MenuItem>
              {isAdmin && <MenuItem icon={AdminIcon} onClick={() => { setMenu(false); nav('/admin') }}>Admin</MenuItem>}
              <MenuItem icon={LogOut} danger onClick={() => { logout(); nav('/login') }}>Log out</MenuItem>
            </Popover>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}

export function MobilePageFallback() {
  return (
    <div className="space-y-4 px-5 pt-16">
      <div className="skeleton h-44 w-full rounded-[20px]" />
      <div className="skeleton h-20 w-full rounded-[14px]" />
      <div className="skeleton h-20 w-full rounded-[14px]" />
    </div>
  )
}

export function PageFallback() {
  return (
    <div className="space-y-5 p-7">
      <div className="skeleton h-28 w-full rounded-[16px]" />
      <div className="grid grid-cols-3 gap-5"><div className="skeleton h-40 rounded-[16px]" /><div className="skeleton h-40 rounded-[16px]" /><div className="skeleton h-40 rounded-[16px]" /></div>
      <div className="skeleton h-72 w-full rounded-[16px]" />
    </div>
  )
}

export default function AppShell() {
  const authed = useApp((s) => s.authed)
  const location = useLocation()
  const outlet = useOutlet()
  const mobile = useIsMobile()
  const ready = useLive((s) => s.ready)
  if (!ready) return mobile ? <MobilePageFallback /> : <PageFallback />
  if (!authed) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (mobile) return <><Suspense fallback={<MobilePageFallback />}><MobileShell fallback={<MobilePageFallback />} /></Suspense><AppLockGate /></>
  return (
    <div className="flex min-h-screen">
      <AppLockGate />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 px-7 pt-7 pb-16">
          <div className="mx-auto max-w-[1200px]">
            <SuspendedBanner className="mb-5" />
            <AnimatePresence mode="wait" initial={false}>
              <m.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
                <Suspense fallback={<PageFallback />}>
                  {outlet}
                </Suspense>
              </m.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  )
}

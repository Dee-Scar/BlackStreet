import { Suspense } from 'react'
import { NavLink, useLocation, useOutlet } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Home, Store, Wallet, ShieldCheck, CircleUser, Users, type LucideIcon } from 'lucide-react'
import { LIVE } from '@/lib/env'
import { MobileNavContext } from '@/components/mobile'
import { cn } from '@/lib/utils'
import { CountBadge } from '@/components/CountBadge'
import { SuspendedBanner } from '@/components/live/SuspendedBanner'
import { useMessageUnread } from '@/store/unread'

/* Bottom tabs, as in BS.pen (M28.1 Home etc.) */
const TABS: { to: string; label: string; icon: LucideIcon; match: string[] }[] = [
  { to: '/home', label: 'Home', icon: Home, match: ['/home', '/bills', '/giftcards'] },
  { to: '/marketplace', label: 'Market', icon: Store, match: LIVE ? ['/marketplace', '/fx', '/merchants', '/crypto', '/agents', '/live'] : ['/marketplace', '/fx', '/merchants', '/crypto', '/agents', '/communities', '/live'] },
  { to: '/wallet', label: 'Wallet', icon: Wallet, match: ['/wallet'] },
  // Live mode: escrow isn't open yet, so the fourth tab is Communities
  LIVE ? { to: '/communities', label: 'Social', icon: Users, match: ['/communities', '/messages'] } : { to: '/p2p', label: 'P2P', icon: ShieldCheck, match: ['/p2p', '/disputes'] },
  { to: '/profile', label: 'Profile', icon: CircleUser, match: ['/profile', '/settings', '/notifications', '/verification', ...(LIVE ? [] : ['/messages'])] },
]

/* Step-by-step flows are full-screen in the designs (no tab bar). */
const FULLSCREEN = [
  /^\/p2p\/buy\//, /^\/p2p\/sellers\//, /^\/p2p\/orders\/[^/]+$/, /^\/p2p\/sell\//, /^\/p2p\/offers\/new/,
  /^\/disputes\//, /^\/agents\/[^/]+\/fund\//, /^\/agents\/(?!requests)[^/]+$/, /^\/agents\/requests\//,
  /^\/crypto\/[^/]+/, /^\/settings/, /^\/live\/[^/]+/, /^\/verification/,
  /^\/bills\/.+/, /^\/giftcards\/.+/, /^\/fx\/.+/, /^\/communities\/[^/]+\/post/, /^\/profile\/edit/,
]

export function MobileTabBar() {
  const { pathname } = useLocation()
  const msgUnread = useMessageUnread()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))]">
      <ul className="mx-auto flex h-[74px] max-w-[460px] items-center rounded-[26px] border border-line bg-surface/95 px-1 shadow-[0_14px_34px_-14px_#00000066] backdrop-blur-xl">
        {TABS.map((t) => {
          const active = t.match.some((p) => pathname === p || pathname.startsWith(p + '/'))
          return (
            <li key={t.to} className="relative flex-1 [&+&]:before:absolute [&+&]:before:top-1/2 [&+&]:before:left-0 [&+&]:before:h-8 [&+&]:before:-translate-y-1/2 [&+&]:before:border-l [&+&]:before:border-line [&+&]:before:content-['']">
              <NavLink to={t.to} className={cn('relative flex flex-col items-center gap-1 pb-1.5 text-[12px] font-medium transition-colors', active ? 'text-gold' : 'text-ink-3')}>
                {active && <m.span layoutId="m-tab" className="absolute -bottom-1.5 h-[3px] w-12 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                <span className="relative">
                  <t.icon className="size-[23px]" strokeWidth={active ? 2.1 : 1.8} fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.25 : 0} />
                  {t.match.includes('/messages') && <CountBadge n={msgUnread} className="-top-1.5 -right-2.5" />}
                </span>
                {t.label}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default function MobileShell({ fallback }: { fallback: React.ReactNode }) {
  const location = useLocation()
  const outlet = useOutlet()
  const tabs = !(FULLSCREEN.some((r) => r.test(location.pathname)) || (location.pathname === '/messages' && location.search.includes('t=')))
  return (
    <MobileNavContext.Provider value={tabs}>
      <div className="min-h-dvh bg-bg">
        <main className="mx-auto max-w-[480px] px-5" style={{ paddingBottom: tabs ? 'calc(100px + env(safe-area-inset-bottom))' : 'calc(24px + env(safe-area-inset-bottom))' }}>
          <SuspendedBanner className="mt-[max(12px,env(safe-area-inset-top))] mb-1" />
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}>
              <Suspense fallback={fallback}>{outlet}</Suspense>
            </m.div>
          </AnimatePresence>
        </main>
        {tabs && <MobileTabBar />}
      </div>
    </MobileNavContext.Provider>
  )
}

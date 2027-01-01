import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, RouterProvider, Navigate, Outlet, useLocation } from 'react-router-dom'
import { LazyMotion, MotionConfig } from 'motion/react'
import { Toaster } from 'sonner'
import { useIsLight } from '@/components/theme'
import AppShell, { PageFallback } from '@/layouts/AppShell'
import { useApp } from '@/store/app'
import { useIsMobile } from '@/lib/device'
import { DesktopNarrow } from '@/components/mobile'
import { Soon } from '@/components/LiveGate'
import RouteError from '@/components/RouteError'
import { isChunkError, reloadForUpdate } from '@/lib/reload'

const loadFeatures = () => import('@/lib/motion-features').then((r) => r.default)

type Page = () => Promise<{ default: React.ComponentType }>

/** Lazy route element. With a second loader, phones get the dedicated mobile screen and only download that. */
/** After a new deploy, an open tab may ask for old file names: reload to get the new version (RouteError covers the rest). */
const fresh = (f: Page): Page => () => f().catch((e) => {
  if (isChunkError(e) && reloadForUpdate()) return new Promise<never>(() => {})
  throw e
})

const L = (f: Page, mobile?: Page) => {
  const C = lazy(fresh(f))
  if (!mobile) return <C />
  const M = lazy(fresh(mobile))
  return <Responsive desktop={C} mobile={M} />
}

/** Phone-designed flow: the mobile screen on phones, the same screen in a centred column on desktop. */
const N = (f: Page) => L(() => f().then((mod) => ({ default: () => <DesktopNarrow><mod.default /></DesktopNarrow> })), f)

function SettingsIndex() { return <Navigate to={useIsMobile() ? '/settings/menu' : '/settings/security'} replace /> }

function Responsive({ desktop: D, mobile: M }: { desktop: React.ComponentType; mobile: React.ComponentType }) {
  return useIsMobile() ? <M /> : <D />
}

function Root() {
  const { pathname } = useLocation()
  const reduce = useApp((s) => s.reduceMotion)
  const theme = useApp((s) => s.theme)
  const accent = useApp((s) => s.accent)

  useEffect(() => {
    const el = document.documentElement
    const mq = matchMedia('(prefers-color-scheme: light)')
    const apply = () => { el.dataset.theme = theme === 'system' ? (mq.matches ? 'light' : 'dark') : theme; document.querySelector('meta[name=theme-color]')?.setAttribute('content', el.dataset.theme === 'light' ? '#f5f4f0' : '#090909') }
    apply()
    el.dataset.density = 'compact' // compact density is always on
    el.dataset.accent = accent
    el.dataset.motion = reduce ? 'reduce' : 'full'
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme, accent, reduce])

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }) }, [pathname])

  // Two-column pages: mark the pinned side column when it has more content than fits,
  // so it scrolls on its own (see .split in index.css); short ones pass the wheel to the page.
  useEffect(() => {
    const mark = () => document.querySelectorAll<HTMLElement>('.split > :last-child').forEach((el) => {
      el.toggleAttribute('data-scrollable', el.scrollHeight > el.clientHeight + 1)
    })
    const ro = new ResizeObserver(mark)
    const watch = () => { mark(); document.querySelectorAll<HTMLElement>('.split > :last-child, .split > :last-child > *').forEach((el) => ro.observe(el)) }
    let raf = 0
    const mo = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(watch) })
    mo.observe(document.body, { childList: true, subtree: true })
    watch()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect() }
  }, [])

  useEffect(() => {
    if (reduce || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let lenis: { raf: (t: number) => void; destroy: () => void } | undefined
    let id = 0
    import('lenis').then(({ default: Lenis }) => {
      lenis = new Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.95, prevent: (node: HTMLElement) => {
        // Let a pinned side column that has more to show scroll natively (checked live, per wheel event)
        const col = node.closest?.<HTMLElement>('.split > :last-child')
        if (!col) return false
        const scrollable = col.scrollHeight > col.clientHeight + 1
        col.toggleAttribute('data-scrollable', scrollable)
        return scrollable
      } })
      const raf = (t: number) => { lenis!.raf(t); id = requestAnimationFrame(raf) }
      id = requestAnimationFrame(raf)
    })
    return () => { cancelAnimationFrame(id); lenis?.destroy() }
  }, [reduce])

  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
      <Suspense fallback={<div className="min-h-screen" />}>
        <Outlet />
      </Suspense>
    </MotionConfig>
  )
}

const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: L(() => import('@/pages/welcome/Welcome'), () => import('@/m/welcome/Welcome')) },
      { path: '/how-it-works', element: L(() => import('@/pages/welcome/HowItWorks'), () => import('@/m/welcome/HowItWorks')) },
      { path: '/onboarding/focus', element: L(() => import('@/pages/welcome/ChooseFocus'), () => import('@/m/welcome/ChooseFocus')) },
      { path: '/onboarding/setup', element: L(() => import('@/pages/welcome/SetupAccount'), () => import('@/m/welcome/SetupAccount')) },

      { path: '/signup', element: L(() => import('@/pages/auth/Signup'), () => import('@/m/auth/Signup')) },
      { path: '/verify-email', element: L(() => import('@/pages/auth/VerifyEmail'), () => import('@/m/auth/VerifyEmail')) },
      { path: '/login', element: L(() => import('@/pages/auth/Login'), () => import('@/m/auth/Login')) },
      { path: '/2fa', element: L(() => import('@/pages/auth/TwoFactor'), () => import('@/m/auth/TwoFactor')) },
      { path: '/forgot', element: L(() => import('@/pages/auth/Forgot'), () => import('@/m/auth/Forgot')) },
      { path: '/reset', element: L(() => import('@/pages/auth/Reset'), () => import('@/m/auth/Reset')) },

      {
        element: <AppShell />,
        children: [
          { path: '/home', element: L(() => import('@/pages/home/Home'), () => import('@/m/home/Home')) },
          { path: '/bills', element: L(() => import('@/pages/bills/Hub'), () => import('@/m/bills/Hub')) },
          { path: '/bills/airtime', element: <Soon server feature="Bill payments">{N(() => import('@/m/bills/Airtime'))}</Soon> },
          { path: '/bills/electricity', element: <Soon server feature="Bill payments">{L(() => import('@/pages/bills/Electricity'), () => import('@/m/bills/Electricity'))}</Soon> },
          { path: '/bills/cable', element: <Soon server feature="Bill payments">{N(() => import('@/m/bills/CableTv'))}</Soon> },
          { path: '/bills/other/:cat', element: <Soon server feature="Bill payments">{N(() => import('@/m/bills/Other'))}</Soon> },
          { path: '/bills/review', element: <Soon server feature="Bill payments">{N(() => import('@/m/bills/Review'))}</Soon> },
          { path: '/bills/receipt/:id', element: L(() => import('@/pages/bills/Receipt'), () => import('@/m/bills/Receipt')) },
          { path: '/giftcards', element: <Soon feature="Gift cards">{L(() => import('@/pages/giftcards/Hub'), () => import('@/m/giftcards/Hub'))}</Soon> },
          { path: '/giftcards/buy/:brand', element: <Soon feature="Gift cards">{N(() => import('@/m/giftcards/Buy'))}</Soon> },
          { path: '/giftcards/sell', element: <Soon feature="Gift cards">{L(() => import('@/pages/giftcards/Sell'), () => import('@/m/giftcards/Sell'))}</Soon> },
          { path: '/giftcards/redeem', element: <Soon feature="Gift cards">{N(() => import('@/m/giftcards/Redeem'))}</Soon> },
          { path: '/giftcards/orders/:id', element: <Soon feature="Gift cards">{L(() => import('@/pages/giftcards/Order'), () => import('@/m/giftcards/Order'))}</Soon> },
          { path: '/marketplace', element: L(() => import('@/pages/home/Marketplace'), () => import('@/m/home/Marketplace')) },

          { path: '/verification', element: <Soon server feature="Identity verification">{L(() => import('@/pages/verification/ChooseLevel'), () => import('@/m/verification/ChooseLevel'))}</Soon> },
          { path: '/verification/details', element: <Soon server feature="Identity verification">{L(() => import('@/pages/verification/PersonalDetails'), () => import('@/m/verification/PersonalDetails'))}</Soon> },
          { path: '/verification/id', element: <Soon server feature="Identity verification">{L(() => import('@/pages/verification/IdDocument'), () => import('@/m/verification/IdDocument'))}</Soon> },
          { path: '/verification/liveness', element: <Soon server feature="Identity verification">{L(() => import('@/pages/verification/Liveness'), () => import('@/m/verification/Liveness'))}</Soon> },
          { path: '/verification/review', element: <Soon server feature="Identity verification">{L(() => import('@/pages/verification/UnderReview'), () => import('@/m/verification/UnderReview'))}</Soon> },
          { path: '/verification/approved', element: <Soon server feature="Identity verification">{L(() => import('@/pages/verification/Approved'), () => import('@/m/verification/Approved'))}</Soon> },

          { path: '/wallet', element: L(() => import('@/pages/wallet/Overview'), () => import('@/m/wallet/Overview')) },
          { path: '/wallet/deposit', element: <Soon server feature="Deposits">{L(() => import('@/pages/wallet/Deposit'), () => import('@/m/wallet/Deposit'))}</Soon> },
          { path: '/wallet/withdraw', element: <Soon server feature="Withdrawals">{L(() => import('@/pages/wallet/Withdraw'), () => import('@/m/wallet/Withdraw'))}</Soon> },
          { path: '/wallet/transfer', element: <Soon server feature="Transfers">{L(() => import('@/pages/wallet/Transfer'), () => import('@/m/wallet/Transfer'))}</Soon> },
          { path: '/wallet/history', element: L(() => import('@/pages/wallet/History'), () => import('@/m/wallet/History')) },
          { path: '/wallet/history/:id', element: L(() => import('@/pages/wallet/TxDetails'), () => import('@/m/wallet/TxDetails')) },

          { path: '/p2p', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/Marketplace'), () => import('@/m/p2p/Marketplace'))}</Soon> },
          { path: '/p2p/orders', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/MyOrders'), () => import('@/m/p2p/MyOrders'))}</Soon> },
          { path: '/p2p/sellers/:id', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/SellerProfile'), () => import('@/m/p2p/SellerProfile'))}</Soon> },
          { path: '/p2p/buy/:offerId', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/BuyAmount'), () => import('@/m/p2p/BuyAmount'))}</Soon> },
          { path: '/p2p/buy/:offerId/review', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/BuyReview'), () => import('@/m/p2p/BuyReview'))}</Soon> },
          { path: '/p2p/orders/:id', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/BuyOrder'), () => import('@/m/p2p/Order'))}</Soon> },
          { path: '/p2p/offers/new', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/CreateOffer'), () => import('@/m/p2p/CreateOffer'))}</Soon> },
          { path: '/p2p/offers/new/rates', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/OfferRates'), () => import('@/m/p2p/OfferRates'))}</Soon> },
          { path: '/p2p/sell/:id', element: <Soon feature="P2P escrow">{L(() => import('@/pages/p2p/SellOrder'), () => import('@/m/p2p/SellOrder'))}</Soon> },

          { path: '/disputes/new/:orderId', element: <Soon feature="P2P escrow">{L(() => import('@/pages/disputes/NewDispute'), () => import('@/m/disputes/NewDispute'))}</Soon> },
          { path: '/disputes/:id', element: <Soon feature="P2P escrow">{L(() => import('@/pages/disputes/DisputeStatus'), () => import('@/m/disputes/DisputeStatus'))}</Soon> },

          { path: '/agents', element: <Soon feature="Payment agents" note="We’re verifying our first payment agents. You’ll be able to browse and hire them here once they’re approved.">{L(() => import('@/pages/agents/Browse'), () => import('@/m/agents/Browse'))}</Soon> },
          { path: '/agents/:id', element: <Soon feature="Payment agents" note="We’re verifying our first payment agents. You’ll be able to browse and hire them here once they’re approved.">{L(() => import('@/pages/agents/AgentProfile'), () => import('@/m/agents/AgentProfile'))}</Soon> },
          { path: '/agents/:id/fund/:serviceId', element: <Soon feature="Agent funding">{L(() => import('@/pages/agents/FundWallet'), () => import('@/m/agents/FundWallet'))}</Soon> },
          { path: '/agents/requests/:reqId', element: <Soon feature="Agent funding">{L(() => import('@/pages/agents/RequestTracking'), () => import('@/m/agents/RequestTracking'))}</Soon> },

          { path: '/fx', element: <Soon feature="FX desks" note="We’re onboarding licensed FX desks. Live quotes from verified merchants will appear here once they’re approved.">{L(() => import('@/pages/markets/FxMarketplace'), () => import('@/m/markets/FxMarketplace'))}</Soon> },
          { path: '/fx/trade/:desk', element: <Soon feature="FX exchange">{L(() => import('@/pages/markets/FxReview'), () => import('@/m/markets/FxReview'))}</Soon> },
          { path: '/fx/orders/:id', element: <Soon feature="FX exchange">{L(() => import('@/pages/markets/FxOrder'), () => import('@/m/markets/FxOrder'))}</Soon> },
          { path: '/merchants', element: <Soon feature="FX desks" note="We’re onboarding licensed FX desks. Live quotes from verified merchants will appear here once they’re approved.">{L(() => import('@/pages/markets/Merchants'), () => import('@/m/markets/Merchants'))}</Soon> },
          { path: '/crypto', element: L(() => import('@/pages/markets/CryptoMarkets'), () => import('@/m/markets/CryptoMarkets')) },
          { path: '/crypto/receipt/:id', element: <Soon feature="Crypto trading">{L(() => import('@/pages/markets/CryptoComplete'), () => import('@/m/markets/CryptoComplete'))}</Soon> },
          { path: '/crypto/:sym', element: L(() => import('@/pages/markets/CryptoAsset'), () => import('@/m/markets/CryptoAsset')) },

          { path: '/communities', element: L(() => import('@/pages/social/Communities'), () => import('@/m/social/Communities')) },
          { path: '/communities/:id', element: L(() => import('@/pages/social/CommunityHome'), () => import('@/m/social/CommunityHome')) },
          { path: '/communities/:id/post', element: L(() => import('@/pages/social/NewPost'), () => import('@/m/social/NewPost')) },
          { path: '/live', element: <Soon feature="Live rooms" note="Live audio rooms for communities are on the way. Join a community now to get notified when its first room goes live.">{L(() => import('@/pages/social/LiveDiscover'), () => import('@/m/social/LiveDiscover'))}</Soon> },
          { path: '/live/:id', element: <Soon feature="Live rooms" note="Live audio rooms for communities are on the way. Join a community now to get notified when its first room goes live.">{L(() => import('@/pages/social/LiveRoom'), () => import('@/m/social/LiveRoom'))}</Soon> },
          { path: '/messages', element: L(() => import('@/pages/social/Messages'), () => import('@/m/social/Messages')) },
          { path: '/admin', element: L(() => import('@/pages/admin/Admin')) },
          { path: '/notifications', element: L(() => import('@/pages/notifications/Notifications'), () => import('@/m/notifications/Notifications')) },

          { path: '/profile', element: L(() => import('@/pages/account/Profile'), () => import('@/m/account/Profile')) },
          { path: '/profile/edit', element: L(() => import('@/pages/account/EditProfile'), () => import('@/m/account/EditProfile')) },
          { path: '/settings', element: <SettingsIndex /> },
          { path: '/settings/:tab', element: L(() => import('@/pages/account/Settings'), () => import('@/m/account/Settings')) },
        ],
      },
      { path: '*', element: L(() => import('@/pages/NotFound')) },
    ],
  },
])

export default function App() {
  const mobile = useIsMobile()
  return (
    <LazyMotion features={loadFeatures} strict>
      <RouterProvider router={router} />
      <Toaster theme={useIsLight() ? 'light' : 'dark'} position={mobile ? "top-center" : "bottom-right"} offset={mobile ? 12 : undefined} toastOptions={{ classNames: { toast: '!bg-surface-2 !border-line-strong !rounded-[14px] !font-sans', description: '!text-ink-2' } }} />
    </LazyMotion>
  )
}

export { PageFallback }

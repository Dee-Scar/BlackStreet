import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { Bell, Headset, Eye, EyeOff, FlaskConical, ChevronDown, TrendingUp, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, ShieldCheck, Lock, Send, Gift, Users, Repeat, Bitcoin, MessageCircle, ArrowRight, ChevronRight, ReceiptText, Zap, Store, MapPin, ChartNoAxesColumnIncreasing, type LucideIcon } from 'lucide-react'
import { useApp, useUnread } from '@/store/app'
import { useMessageUnread } from '@/store/unread'
import { useTitle } from '@/store/shell'
import { StatusBadge, Verified, useCountdown } from '@/components/ui'
import { MIconBtn, MRow, MSection, MSheet } from '@/components/mobile'
import { BMark, B_PATH } from '@/components/brand'
import { CountBadge } from '@/components/CountBadge'
import { NumberTicker } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { NGN_PER_USD } from '@/data/markets'
import { txVisual } from '@/pages/wallet/shared'
import { cn, fmtTime, mmss, ngn } from '@/lib/utils'
import { RateStrip } from '@/components/RateStrip'
import { LIVE } from '@/lib/env'

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
const MIN = 60_000

export default function MHome() {
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const w = useApp((s) => s.wallet)
  const hide = useApp((s) => s.hideBalances)
  const toggleHide = useApp((s) => s.toggleHide)
  const orders = useApp((s) => s.orders)
  const txns = useApp((s) => s.txns)
  const unread = useUnread()
  const msgUnread = useMessageUnread()
  const [usd, setUsd] = useState(false)
  const [all, setAll] = useState(false)
  useTitle('Home')

  const total = w.available + w.reserved + w.pending
  const shown = usd ? total / NGN_PER_USD : total
  const escrow = orders.filter((o) => (o.role === 'buyer' && (o.status === 'reserved' || o.status === 'paid')) || (o.role === 'seller' && o.status === 'paid')).sort((a, b) => b.createdAt - a.createdAt)[0]
  const recent = [...txns].sort((a, b) => b.at - a.at).slice(0, 3)

  return (
    <div className="pt-[max(14px,env(safe-area-inset-top))]">
      {/* Header */}
      <header className="mb-5 flex items-center justify-between gap-3">
        <span className="inline-flex min-w-0 items-center gap-3">
          <BMark size={44} className="rounded-[12px]" />
          <span className="truncate font-display text-[17px] font-extrabold tracking-[0.16em] text-ink">BLACKSTREET</span>
        </span>
        <div className="flex items-center gap-2.5">
          <MIconBtn icon={Headset} label="Contact support" className="size-11 border-line bg-surface shadow-[0_6px_16px_-10px_#0000004d]" onClick={() => nav('/messages?t=support')} />
          <MIconBtn icon={Bell} label="Notifications" count={unread} className="size-11 border-line bg-surface shadow-[0_6px_16px_-10px_#0000004d]" onClick={() => nav('/notifications')} />
        </div>
      </header>

      {/* Balance */}
      <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative isolate overflow-hidden rounded-[24px] px-[22px] pt-[22px] pb-[18px] [background-image:var(--bal-card)] [box-shadow:var(--bal-shadow)] [color:var(--bal-ink)]">
        <BalanceSheen />
        <div className="relative flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-1.5 font-display text-[17px]">
            <span className="truncate"><span className="[color:var(--bal-ink-2)]">{greeting()}, </span><span className="font-bold">{user.first}</span></span>{user.kyc === 'approved' && <Verified />}
          </p>
          <button type="button" onClick={() => setUsd((v) => !v)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-bold backdrop-blur [background:var(--bal-pill)] [border-color:var(--bal-pill-line)]">{usd ? 'USD' : 'NGN'}<ChevronDown className="size-3.5" /></button>
        </div>
        <div className="relative mt-6 flex items-center gap-2 text-[14px] [color:var(--bal-ink-2)]">
          <span className="whitespace-nowrap">Total balance</span>
          <button type="button" onClick={toggleHide} aria-label={hide ? 'Show balances' : 'Hide balances'}>{hide ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}</button>
          {!LIVE && <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] [background:var(--bal-pill)]"><FlaskConical className="size-3" />Simulated</span>}
        </div>
        <div className="relative mt-1.5 flex items-baseline gap-2 font-display font-extrabold">
          {hide ? <span className="text-[40px] tracking-[0.2em]">••••••</span> : (
            <>
              <span className="text-[34px] [color:var(--bal-cur)]">{usd ? '$' : '₦'}</span>
              <span className="flex items-baseline">
                <NumberTicker value={Math.floor(Math.round(shown * 100) / 100)} className="text-[50px] leading-none tracking-[-0.03em]" />
                <span className="text-[30px] leading-none">.{String(Math.round(shown * 100) % 100).padStart(2, '0')}</span>
              </span>
            </>
          )}
        </div>
        <div className="relative mt-5 flex items-center gap-2.5 border-t pt-3.5 text-[13.5px] [border-color:var(--bal-line)] [color:var(--bal-ink-2)]">
          <ChartNoAxesColumnIncreasing className="size-[18px] shrink-0" />
          <span className="truncate">{hide ? '•••• reserved · •••• pending' : `${ngn(w.reserved, 0)} reserved · ${ngn(w.pending, 0)} pending`}</span>
          {!LIVE && <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold"><TrendingUp className="size-3.5" />+2.8%</span>}
        </div>
      </m.section>
      <RateStrip />

      {/* Quick actions */}
      <div className="mt-5 grid grid-cols-4 gap-2.5">
        <QTile icon={ArrowDownToLine} label="Deposit" onClick={() => nav('/wallet/deposit')} />
        <QTile icon={ArrowUpFromLine} label="Withdraw" onClick={() => nav('/wallet/withdraw')} />
        <QTile icon={ArrowLeftRight} label="Transfer" onClick={() => nav('/wallet/transfer')} />
        <QTile icon={ShieldCheck} label="P2P" onClick={() => nav('/p2p')} />
        <QTile icon={Users} label="Communities" onClick={() => nav('/communities')} />
        <QTile icon={Repeat} label="FX Exchange" onClick={() => nav('/fx')} />
        <QTile icon={Bitcoin} label="Crypto" onClick={() => nav('/crypto')} />
        <QTile icon={MessageCircle} label="Messages" count={msgUnread} onClick={() => nav('/messages')} />
      </div>

      {/* Our services */}
      <section className="mt-7">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="font-display text-[20px] font-bold">Our Services</h2>
          <button type="button" onClick={() => setAll(true)} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-gold">See all<ArrowRight className="size-4" /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <ServiceCard art={<ServiceArt icon={ReceiptText} badge={Zap} />} title="Pay bills" sub="Quick and easy bill payments" onClick={() => nav('/bills')} delay={0.15} />
          <ServiceCard art={<ServiceArt icon={Gift} />} title="Gift cards" sub="For every occasion" onClick={() => nav('/giftcards')} delay={0.2} />
        </div>
      </section>
      <MSheet open={all} onClose={() => setAll(false)} title="All services">
        <div className="grid grid-cols-2 gap-2.5">
          {SERVICES.map((x) => (
            <button key={x.to} type="button" onClick={() => { setAll(false); nav(x.to) }} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface-2 p-3 text-left active:scale-[0.98] transition-transform">
              <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-gold/12 text-gold"><x.icon className="size-[19px]" /></span>
              <span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{x.t}</span><span className="block truncate text-[11.5px] text-ink-3">{x.s}</span></span>
            </button>
          ))}
        </div>
      </MSheet>

      {/* Active escrow */}
      {escrow && <EscrowCard id={escrow.id} />}

      {/* Recent activity */}
      <MSection title="Recent activity" action="History" onAction={() => nav('/wallet/history')}>
        <div className="space-y-2.5">
          {recent.map((t) => {
            const v = txVisual(t)
            return (
              <MRow key={t.id} icon={v.icon} iconTone="text-gold" title={t.title} sub={fmtTime(t.at)} onClick={() => nav(`/wallet/history/${t.id}`)}
                right={<>
                  <span className={cn('block font-display text-[15px] font-bold num', t.amount > 0 ? 'text-green' : 'text-ink')}>{hide ? '₦ ••••' : `${t.amount > 0 ? '+' : '−'}${ngn(Math.abs(t.amount), 0)}`}</span>
                  <StatusBadge status={t.status} className="mt-1 px-2 py-[2px] text-[10.5px] [&_svg]:size-3" />
                </>} />
            )
          })}
          {recent.length === 0 && (
            <div className="rounded-[16px] border border-dashed border-line-strong px-4 py-6 text-center">
              <p className="text-[14px] font-semibold">No activity yet</p>
              <p className="mt-1 text-xs text-ink-3">Your deposits, transfers and bills will show up here.</p>
            </div>
          )}
        </div>
      </MSection>
    </div>
  )

}

const SERVICES = [
  { icon: ReceiptText, t: 'Pay bills', s: 'Airtime, power, TV', to: '/bills' },
  { icon: Gift, t: 'Gift cards', s: 'Buy, sell, redeem', to: '/giftcards' },
  { icon: ShieldCheck, t: 'P2P', s: 'Trade USDT safely', to: '/p2p' },
  { icon: Repeat, t: 'FX Exchange', s: 'Swap currencies', to: '/fx' },
  { icon: Bitcoin, t: 'Crypto', s: 'Live prices', to: '/crypto' },
  { icon: Store, t: 'Marketplace', s: 'Buy and sell', to: '/marketplace' },
  { icon: MapPin, t: 'Agents', s: 'Cash in and out', to: '/agents' },
  { icon: Users, t: 'Communities', s: 'Groups and chats', to: '/communities' },
]

function QTile({ icon: Icon, label, onClick, count }: { icon: LucideIcon; label: string; onClick: () => void; count?: number }) {
  return (
    <button type="button" onClick={onClick}
      className="relative flex aspect-[0.92] min-w-0 flex-col items-center justify-center gap-2.5 rounded-[18px] border border-line bg-[linear-gradient(180deg,var(--color-surface-2),var(--color-surface))] shadow-[0_8px_18px_-14px_#00000059] transition-transform active:scale-95">
      <Icon className="size-[28px] text-gold" strokeWidth={1.8} />
      <span className="max-w-full truncate px-1 text-[12px] font-medium tracking-[-0.01em] text-ink">{label}</span>
      {count !== undefined && <CountBadge n={count} />}
    </button>
  )
}

/** Gold tile with a glyph (and optional little badge), standing in for the service illustrations. */
function ServiceArt({ icon: Icon, badge: Badge }: { icon: LucideIcon; badge?: LucideIcon }) {
  return (
    <span className="relative grid size-[58px] shrink-0 place-items-center rounded-[16px] border border-gold/30 bg-[linear-gradient(145deg,#f7e4b8,#e0b566)] text-[#5b3f0f] shadow-[inset_0_1px_0_#ffffff80,0_10px_20px_-12px_#b8893a]">
      <Icon className="size-[28px]" strokeWidth={1.7} />
      {Badge && <span className="absolute -right-1.5 -bottom-1.5 grid size-[22px] place-items-center rounded-full bg-gold text-on-gold ring-2 ring-surface"><Badge className="size-3" fill="currentColor" /></span>}
    </span>
  )
}

function ServiceCard({ art, title, sub, onClick, delay }: { art: React.ReactNode; title: string; sub: string; onClick: () => void; delay: number }) {
  return (
    <m.button type="button" onClick={onClick} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} whileTap={{ scale: 0.97 }}
      className="relative flex min-h-[96px] items-start gap-3 rounded-[18px] border border-line bg-[linear-gradient(180deg,var(--color-surface-2),var(--color-surface))] p-3.5 pr-3 pb-9 text-left shadow-[0_8px_18px_-14px_#00000059]">
      {art}
      <span className="min-w-0 pt-0.5">
        <span className="block text-[15.5px] font-bold leading-tight">{title}</span>
        <span className="mt-1 block text-[12px] leading-snug text-ink-3">{sub}</span>
      </span>
      <span className="absolute right-3 bottom-3 grid size-6 place-items-center rounded-full border border-gold/40 bg-gold/15 text-gold"><ChevronRight className="size-3.5" strokeWidth={2.4} /></span>
    </m.button>
  )
}

/** Light sweeps, rings and the B watermark on the gold balance card. */
function BalanceSheen() {
  const id = useId().replace(/:/g, '')
  return (
    <svg aria-hidden viewBox="0 0 350 200" preserveAspectRatio="xMaxYMid slice" className="pointer-events-none absolute inset-0 -z-10 size-full">
      <defs>
        <linearGradient id={'s' + id} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="var(--bal-sheen)" stopOpacity="0" /><stop offset="0.55" stopColor="var(--bal-sheen)" stopOpacity="0.32" /><stop offset="1" stopColor="var(--bal-sheen)" stopOpacity="0.05" /></linearGradient>
        <radialGradient id={'r' + id} cx="1" cy="0" r="0.75"><stop offset="0" stopColor="var(--bal-sheen)" stopOpacity="0.3" /><stop offset="1" stopColor="var(--bal-sheen)" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="350" height="200" fill={'url(#r' + id + ')'} />
      <circle cx="372" cy="-18" r="160" fill="var(--bal-sheen)" fillOpacity="0.07" stroke="var(--bal-sheen)" strokeOpacity="0.28" />
      <circle cx="392" cy="-36" r="128" fill="none" stroke="var(--bal-sheen)" strokeOpacity="0.16" />
      <path d="M120 200 C 205 168, 275 130, 350 52 L 350 200 Z" fill={'url(#s' + id + ')'} />
      <path d="M170 200 C 240 165, 298 122, 350 86" fill="none" stroke="var(--bal-sheen)" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M205 200 C 262 172, 310 140, 350 112" fill="none" stroke="var(--bal-sheen)" strokeOpacity="0.25" />
      <g transform="translate(298 56) scale(0.42)" opacity="0.2"><path d={B_PATH} fill="var(--bal-sheen)" fillRule="evenodd" /></g>
    </svg>
  )
}

function EscrowCard({ id }: { id: string }) {
    const nav = useNavigate()
    const o = useApp((s) => s.orders.find((x) => x.id === id))!
    const cp = sellerById(o.sellerId)
    const buying = o.role === 'buyer'
    const deadline = o.status === 'paid' ? (o.paidAt ?? o.createdAt) + 15 * MIN : (o.reservedAt ?? o.createdAt) + 30 * MIN
    const left = useCountdown(deadline)
    const step = o.status === 'reserved' ? 2 : 3
    const to = buying ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`
    return (
      <MSection title="Active escrow" action="View all" onAction={() => nav('/p2p/orders')}>
        <div className="rounded-[16px] border border-line bg-surface p-4">
          <button type="button" onClick={() => nav(to)} className="flex w-full items-center gap-3 text-left">
            <span className="grid size-10 place-items-center rounded-[10px] bg-gold-soft text-gold"><Lock className="size-[18px]" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{buying ? 'Buying' : 'Selling'} {o.qty.toLocaleString()} USDT</span>
              <span className="block truncate text-xs text-ink-3">{cp?.name} · order #{o.id.replace('BS-P2P-', 'BK-')}</span>
            </span>
            <span className={cn('font-mono text-[15px] font-semibold', left < 300 ? 'text-red' : 'text-gold')}>{mmss(left)}</span>
          </button>
          <div className="mt-3.5 grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((i) => <span key={i} className={cn('h-1 rounded-full', i <= step ? 'bg-gold' : 'bg-surface-3')} />)}
          </div>
          <button type="button" onClick={() => nav(to)} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-gold font-display text-[15px] font-semibold text-on-gold active:scale-[0.98] transition-transform">
            <Send className="size-4" />{buying ? (o.status === 'reserved' ? 'Mark payment sent' : 'View order') : 'Review payment'}
          </button>
        </div>
      </MSection>
    )
  }

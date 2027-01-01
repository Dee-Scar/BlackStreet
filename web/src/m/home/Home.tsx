import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { Bell, Headset, Eye, EyeOff, FlaskConical, ChevronDown, TrendingUp, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, ShieldCheck, Lock, Send, Receipt, Gift, Users, Repeat, Bitcoin, MessageCircle } from 'lucide-react'
import { useApp, useUnread } from '@/store/app'
import { useMessageUnread } from '@/store/unread'
import { useTitle } from '@/store/shell'
import { StatusBadge, Verified, useCountdown } from '@/components/ui'
import { HeroSketch, MBrand, MIconBtn, MQuickAction, MRow, MSection } from '@/components/mobile'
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
  useTitle('Home')

  const total = w.available + w.reserved + w.pending
  const shown = usd ? total / NGN_PER_USD : total
  const escrow = orders.filter((o) => (o.role === 'buyer' && (o.status === 'reserved' || o.status === 'paid')) || (o.role === 'seller' && o.status === 'paid')).sort((a, b) => b.createdAt - a.createdAt)[0]
  const recent = [...txns].sort((a, b) => b.at - a.at).slice(0, 3)

  return (
    <div className="pt-[max(14px,env(safe-area-inset-top))]">
      {/* Greeting */}
      <header className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <MBrand size={34} />
          <div className="flex items-center gap-2.5">
            <MIconBtn icon={Headset} label="Contact support" onClick={() => nav('/messages?t=support')} />
            <MIconBtn icon={Bell} label="Notifications" count={unread} onClick={() => nav('/notifications')} />
          </div>
        </div>
      </header>

      {/* Balance */}
      <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative isolate overflow-hidden rounded-[22px] border border-gold/35 bg-[image:var(--hero-card)] p-[18px] shadow-[0_20px_50px_-24px_#d5ad6255]">
        <HeroSketch />
        {/* Greeting — first line of the balance card */}
        <p className="relative mb-3.5 flex items-center gap-1.5 border-b border-line/70 pb-3 font-display text-[16px] font-semibold">
          <span className="truncate"><span className="font-normal text-ink-2">{greeting()}, </span>{user.first}</span>{user.kyc === 'approved' && <Verified />}
        </p>
        <div className="relative flex items-center gap-2">
          <span className="whitespace-nowrap text-[13px] text-ink-3">Total balance</span>
          <button type="button" onClick={toggleHide} aria-label={hide ? 'Show balances' : 'Hide balances'} className="text-ink-3">{hide ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
          {!LIVE && <span className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap rounded-full bg-ink/5 px-2 py-0.5 text-[11px] text-ink-3"><FlaskConical className="size-3 shrink-0" /><span className="truncate">Simulated</span></span>}
          <button type="button" onClick={() => setUsd((v) => !v)} className="ml-auto inline-flex items-center gap-1 rounded-full border border-line-strong bg-bg/40 px-3 py-1 text-xs font-semibold">{usd ? 'USD' : 'NGN'}<ChevronDown className="size-3.5 text-ink-3" /></button>
        </div>
        <div className="relative mt-4 flex items-baseline gap-1.5 font-display font-bold">
          {hide ? <span className="text-[34px] tracking-[0.2em]">••••••</span> : (
            <>
              <span className="text-[26px] text-ink-3">{usd ? '$' : '₦'}</span>
              <NumberTicker value={Math.floor(Math.round(shown * 100) / 100)} className="text-[38px] leading-none tracking-[-0.02em]" />
              <span className="text-[20px] text-ink-3">.{String(Math.round(shown * 100) % 100).padStart(2, '0')}</span>
            </>
          )}
        </div>
        <div className="relative mt-4 flex items-center gap-2.5 text-xs text-ink-3">
          {!LIVE && <span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2 py-1 font-semibold text-green"><TrendingUp className="size-3.5" />+2.8%</span>}
          <span className="truncate">{hide ? '•••• reserved · •••• pending' : `${ngn(w.reserved, 0)} reserved · ${ngn(w.pending, 0)} pending`}</span>
        </div>
      </m.section>
      <RateStrip />

      {/* Quick actions */}
      <div className="mt-4 grid grid-cols-4 gap-y-4 rounded-[18px] border border-line bg-surface px-2 py-4">
        <MQuickAction icon={ArrowDownToLine} label="Deposit" onClick={() => nav('/wallet/deposit')} />
        <MQuickAction icon={ArrowUpFromLine} label="Withdraw" onClick={() => nav('/wallet/withdraw')} />
        <MQuickAction icon={ArrowLeftRight} label="Transfer" onClick={() => nav('/wallet/transfer')} />
        <MQuickAction icon={ShieldCheck} label="P2P" onClick={() => nav('/p2p')} />
        <MQuickAction icon={Users} label="Communities" onClick={() => nav('/communities')} />
        <MQuickAction icon={Repeat} label="FX Exchange" onClick={() => nav('/fx')} />
        <MQuickAction icon={Bitcoin} label="Crypto" onClick={() => nav('/crypto')} />
        <MQuickAction icon={MessageCircle} label="Messages" count={msgUnread} onClick={() => nav('/messages')} />
      </div>

      {/* Services — bills and gift cards */}
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {[
          { icon: Receipt, t: 'Pay bills', s: 'Airtime · power · TV', to: '/bills', tone: 'text-gold bg-gold/12' },
          { icon: Gift, t: 'Gift cards', s: 'Buy · sell · redeem', to: '/giftcards', tone: 'text-green bg-green/12' },
        ].map((x, i) => (
          <m.button key={x.to} type="button" onClick={() => nav(x.to)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.05 }} whileTap={{ scale: 0.97 }}
            className="flex aspect-square flex-col justify-between rounded-[16px] border border-line bg-surface p-4 text-left">
            <span className={cn('grid size-12 shrink-0 place-items-center rounded-[13px]', x.tone)}><x.icon className="size-[22px]" /></span>
            <span className="min-w-0"><span className="block text-[16px] font-semibold">{x.t}</span><span className="mt-0.5 block truncate text-[12px] text-ink-3">{x.s}</span></span>
          </m.button>
        ))}
      </div>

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

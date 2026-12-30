import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ChevronRight, Gift, Globe2, Handshake, Radio, RefreshCw, ShieldCheck, Users } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { MHeader } from '@/components/mobile'
import { CoinBadge } from '@/m/markets/shared'
import { assets, loadMarkets, NGN_PER_USD, useLivePrices, useMarket } from '@/data/markets'
import { useIsMobile } from '@/lib/device'
import { cn, ngn } from '@/lib/utils'

const SOON = [
  { to: '/p2p', icon: ShieldCheck, t: 'P2P escrow', s: 'Buy & sell USDT safely', tone: 'text-gold bg-gold/15' },
  { to: '/fx', icon: Globe2, t: 'FX desks', s: 'Cross-border quotes', tone: 'text-blue bg-blue/15' },
  { to: '/agents', icon: Handshake, t: 'Payment agents', s: 'Fund trading wallets', tone: 'text-green bg-green/15' },
  { to: '/giftcards', icon: Gift, t: 'Gift cards', s: 'Buy · sell · redeem', tone: 'text-[#B98CFF] bg-[#9945FF]/15' },
  { to: '/live', icon: Radio, t: 'Live rooms', s: 'Audio rooms for communities', tone: 'text-red bg-red/15' },
]

const usd = (n: number) => '$' + n.toLocaleString(undefined, { minimumFractionDigits: n < 10 ? 4 : 2, maximumFractionDigits: n < 10 ? 4 : 2 })
const time = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

/** Live-mode Market tab: only real data (CoinGecko prices) plus what's coming. */
export default function LiveMarket() {
  useTitle('Market', 'Live crypto prices and what’s coming next')
  const nav = useNavigate()
  const mobile = useIsMobile()
  useLivePrices()
  const { at, ok, error } = useMarket()
  const list = [...assets].sort((a, b) => a.rank - b.rank)

  return (
    <div className={cn(!mobile && 'mx-auto max-w-[920px]')}>
      {mobile ? <MHeader title="Market" /> : <h1 className="mb-1 font-display text-[28px] font-bold tracking-[-0.02em]">Market</h1>}
      <p className={cn('mb-4 text-sm text-ink-3', mobile && '-mt-2')}>Real-time prices. Trading opens once our licensed partners are live.</p>

      {/* USDT/NGN reference */}
      <section className="relative overflow-hidden rounded-[18px] border border-gold/35 bg-[image:var(--hero-card)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-ink-3">USDT / NGN market rate</span>
          <button type="button" onClick={() => void loadMarkets(true)} aria-label="Refresh prices" className="text-ink-3 active:rotate-180 transition-transform"><RefreshCw className="size-4" /></button>
        </div>
        <p className="mt-2 font-display text-[30px] font-bold leading-none tracking-[-0.02em]">{ok ? ngn(NGN_PER_USD) : '—'}</p>
        <p className="mt-2 text-xs text-ink-3">{ok ? `Global average from CoinGecko · updated ${time(at)}` : error ? 'Couldn’t load prices. Check your connection and tap refresh.' : 'Loading live prices…'}</p>
      </section>

      {/* Prices */}
      <h2 className="mt-6 mb-2.5 font-display text-[17px] font-semibold">Crypto prices</h2>
      <div className={cn('overflow-hidden rounded-[16px] border border-line bg-surface', !mobile && 'grid grid-cols-2 [&>button:nth-child(odd)]:border-r [&>button]:border-line')}>
        {list.map((a, i) => {
          const up = a.change >= 0
          return (
            <button key={a.sym} type="button" onClick={() => nav(`/crypto/${a.sym.toLowerCase()}`)}
              className={cn('flex w-full items-center gap-3 px-3.5 py-3 text-left active:bg-surface-2 hover:bg-surface-2/60', i > 0 && (mobile ? 'border-t border-line' : i > 1 && 'border-t border-line'))}>
              <CoinBadge sym={a.sym} size={36} />
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{a.name}</span><span className="block text-xs text-ink-3">{a.sym}</span></span>
              <span className="text-right">
                <m.span key={ok ? a.price : 'x'} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="block font-mono text-[13.5px] font-semibold">{ok ? usd(a.price) : '—'}</m.span>
                <span className="block font-mono text-[11.5px] text-ink-3">{ok ? ngn(a.price * NGN_PER_USD, 0) : ''}</span>
              </span>
              <span className={cn('w-[62px] text-right font-mono text-[12px] font-semibold', !ok ? 'text-ink-3' : up ? 'text-green' : 'text-red')}>{ok ? `${up ? '+' : ''}${a.change.toFixed(2)}%` : ''}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-[11px] text-ink-3">Prices are for reference. 24 h change shown.</p>

      {/* Coming soon */}
      <h2 className="mt-6 mb-2.5 font-display text-[17px] font-semibold">Coming soon</h2>
      <div className={cn('grid gap-2.5', mobile ? 'grid-cols-2' : 'grid-cols-3')}>
        {SOON.map((d) => (
          <button key={d.to} type="button" onClick={() => nav(d.to)} className="relative rounded-[16px] border border-line bg-surface p-3.5 text-left active:bg-surface-2 hover:border-line-strong">
            <span className="absolute top-3 right-3 rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-semibold text-ink-3">Soon</span>
            <span className={cn('grid size-10 place-items-center rounded-[11px]', d.tone)}><d.icon className="size-[18px]" /></span>
            <p className="mt-3 text-[15px] font-semibold">{d.t}</p>
            <p className="text-xs text-ink-3">{d.s}</p>
          </button>
        ))}
        <button type="button" onClick={() => nav('/communities')} className="rounded-[16px] border border-gold/40 bg-gold/[0.06] p-3.5 text-left active:bg-gold/10">
          <span className="grid size-10 place-items-center rounded-[11px] bg-gold/15 text-gold"><Users className="size-[18px]" /></span>
          <p className="mt-3 flex items-center gap-1 text-[15px] font-semibold">Communities<ChevronRight className="size-4 text-gold" /></p>
          <p className="text-xs text-ink-3">Open now</p>
        </button>
      </div>
      <div className="h-6" />
    </div>
  )
}

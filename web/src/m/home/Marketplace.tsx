import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowLeftRight, Bitcoin, ChevronRight, Handshake, Radio, Search, ShieldCheck, Users } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MHeader, MIconBtn, MSection } from '@/components/mobile'
import { assets, NGN_PER_USD, useLivePrices } from '@/data/markets'
import { offers, sellerById } from '@/data/p2p'
import { rooms } from '@/data/social'
import { cn, ngn } from '@/lib/utils'
import { CoinBadge } from '@/m/markets/shared'

const DESKS = [
  { to: '/p2p', icon: ShieldCheck, t: 'P2P escrow', s: 'Buy & sell USDT', tone: 'text-gold bg-gold/15' },
  { to: '/crypto', icon: Bitcoin, t: 'Crypto', s: 'Spot at live rates', tone: 'text-amber bg-amber/15' },
  { to: '/fx', icon: ArrowLeftRight, t: 'FX desks', s: 'Cross-border quotes', tone: 'text-blue bg-blue/15' },
  { to: '/agents', icon: Handshake, t: 'Agents', s: 'Fund trading wallets', tone: 'text-green bg-green/15' },
  { to: '/communities', icon: Users, t: 'Communities', s: 'Trade circles', tone: 'text-[#B98CFF] bg-[#9945FF]/15' },
  { to: '/live', icon: Radio, t: 'Live rooms', s: `${rooms.length} on air now`, tone: 'text-red bg-red/15' },
]

export default function MMarketplace() {
  useTitle('Market')
  const nav = useNavigate()
  const { prices } = useLivePrices()
  const user = useApp((s) => s.user)
  const top = offers.filter((o) => o.side === 'sell').sort((a, b) => a.rate - b.rate).slice(0, 3)
  const ticker = assets.filter((a) => !a.stable).slice(0, 4)

  return (
    <div>
      <MHeader title="Market" right={<MIconBtn icon={Search} label="Search markets" onClick={() => nav('/crypto')} />} />
      <p className="-mt-2 mb-4 text-sm text-ink-3">Everything {user.name.split(' ')[0]} can trade, in one place.</p>

      <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {ticker.map((a) => {
          const p = (prices[a.sym] ?? a.price) * NGN_PER_USD
          return (
            <button key={a.sym} type="button" onClick={() => nav(`/crypto/${a.sym.toLowerCase()}`)} className="flex shrink-0 items-center gap-2.5 rounded-[14px] border border-line bg-surface py-2.5 pr-4 pl-2.5">
              <CoinBadge sym={a.sym} size={32} />
              <span className="text-left"><span className="block font-mono text-[13px] font-semibold">{ngn(p, 0)}</span><span className={cn('block font-mono text-[11px]', a.change >= 0 ? 'text-green' : 'text-red')}>{a.change >= 0 ? '+' : ''}{a.change.toFixed(2)}%</span></span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {DESKS.map((d, i) => (
          <m.button key={d.to} type="button" onClick={() => nav(d.to)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            className="rounded-[16px] border border-line bg-surface p-3.5 text-left active:bg-surface-2">
            <span className={cn('grid size-10 place-items-center rounded-[11px]', d.tone)}><d.icon className="size-[18px]" /></span>
            <p className="mt-3 text-[15px] font-semibold">{d.t}</p>
            <p className="text-xs text-ink-3">{d.s}</p>
          </m.button>
        ))}
      </div>

      <MSection title="Best USDT rates" action="See all" onAction={() => nav('/p2p')}>
        <div className="space-y-2.5">
          {top.map((o, i) => {
            const s = sellerById(o.sellerId)!
            return (
              <button key={o.id} type="button" onClick={() => nav(`/p2p/buy/${o.id}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-left active:bg-surface-2">
                <Avatar name={s.name} size={36} online />
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{s.name}</span><span className="block text-xs text-ink-3">{s.completion}% · {o.methods[0]}</span></span>
                <span className="text-right"><span className="block font-display text-[15px] font-bold text-gold num">{ngn(o.rate)}</span>{i === 0 && <span className="block text-[11px] font-semibold text-green">Best rate</span>}</span>
              </button>
            )
          })}
        </div>
      </MSection>

      <MSection title="Live now" action="All rooms" onAction={() => nav('/live')}>
        <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {rooms.slice(0, 4).map((r) => (
            <button key={r.id} type="button" onClick={() => nav(`/live/${r.id}`)} className="w-[220px] shrink-0 rounded-[16px] border border-line p-3.5 text-left" style={{ background: `linear-gradient(160deg, ${r.color}, #141414 75%)` }}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red/90 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" />LIVE</span>
              <p className="mt-2.5 line-clamp-2 text-sm font-semibold">{r.title}</p>
              <p className="mt-1.5 flex items-center gap-1 truncate text-xs text-ink-3">{r.group} · {r.listeners} listening<ChevronRight className="ml-auto size-3.5" /></p>
            </button>
          ))}
        </div>
      </MSection>
    </div>
  )
}

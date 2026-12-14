import { Link } from 'react-router-dom'
import { ArrowRight, ArrowLeftRight, Users, Globe2, Bitcoin, Radio, ShieldCheck, Zap, Headphones, TrendingUp, TrendingDown } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Avatar, Badge, Button, IconBox, Panel, Verified } from '@/components/ui'
import { GridBackdrop, Item, LiveDot, Marquee, NumberTicker, Page, Reveal, RotatingWords, Spotlight, Stagger } from '@/components/fx'
import { offers, sellerById } from '@/data/p2p'
import { agents } from '@/data/agents'
import { assets, useLivePrices, NGN_PER_USD } from '@/data/markets'
import { rooms } from '@/data/social'
import { CoinIcon } from '@/pages/markets/CryptoMarkets'
import { cn, ngn } from '@/lib/utils'

const bestBuy = Math.min(...offers.filter((o) => o.side === 'sell').map((o) => o.rate))
const bestSell = Math.max(...offers.filter((o) => o.side === 'buy').map((o) => o.rate))

const desks = [
  { to: '/p2p', icon: ArrowLeftRight, t: 'P2P USDT', d: 'Buy and sell USDT with verified merchants. Every trade is held in escrow.', stat: `${offers.length} live offers`, tone: 'gold' as const },
  { to: '/agents', icon: Users, t: 'Funding agents', d: 'Fund or withdraw from Exness, Deriv, Bybit and more through vetted agents.', stat: `${agents.length} agents online`, tone: 'green' as const },
  { to: '/fx', icon: Globe2, t: 'FX desk', d: 'Request quotes for USD, GBP, EUR, CNY and more from licensed merchants.', stat: 'Quotes in ~7 min', tone: 'blue' as const },
  { to: '/crypto', icon: Bitcoin, t: 'Crypto', d: 'Buy BTC, ETH, SOL and more with your USDT balance at live rates.', stat: `${assets.length} assets`, tone: 'amber' as const },
]

export default function Marketplace() {
  useTitle('Marketplace', 'Every way to move money on BlackStreet')
  const { prices } = useLivePrices()
  const live = rooms.slice(0, 3)
  const topAgents = [...agents].sort((a, b) => b.rating - a.rating).slice(0, 4)
  const topOffers = offers.filter((o) => o.side === 'sell').sort((a, b) => a.rate - b.rate).slice(0, 4)

  return (
    <Page>
      {/* Hero */}
      <Reveal>
        <section className="card relative overflow-hidden px-10 py-10">
          <GridBackdrop />
          <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-gold/15 blur-3xl" />
          <div className="relative flex items-end justify-between gap-10">
            <div className="max-w-xl">
              <Badge tone="gold" pulse>Markets open · 24/7</Badge>
              <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.1] tracking-tight">
                One place to <RotatingWords words={['trade USDT', 'fund brokers', 'swap FX', 'buy crypto']} className="text-gold" />
              </h1>
              <p className="mt-3 text-ink-2">Escrow-protected trades, vetted agents and live rates — all paid from your BlackStreet wallet.</p>
              <div className="mt-6 flex gap-3">
                <Button size="lg" to="/p2p" iconRight={ArrowRight}>Start trading</Button>
                <Button size="lg" variant="secondary" to="/p2p/offers/new">Post an offer</Button>
              </div>
            </div>
            <div className="grid w-[380px] grid-cols-2 gap-3">
              <div className="rounded-[14px] border border-line bg-surface-2/80 p-4 backdrop-blur">
                <div className="text-xs text-ink-3">Best buy rate</div>
                <NumberTicker value={bestBuy} format={(n) => ngn(n)} className="mt-1 block font-display text-xl font-bold num" />
                <div className="mt-1 text-xs text-ink-3">per USDT</div>
              </div>
              <div className="rounded-[14px] border border-line bg-surface-2/80 p-4 backdrop-blur">
                <div className="text-xs text-ink-3">Best sell rate</div>
                <NumberTicker value={bestSell} format={(n) => ngn(n)} className="mt-1 block font-display text-xl font-bold num" />
                <div className="mt-1 text-xs text-ink-3">per USDT</div>
              </div>
              <div className="col-span-2 flex items-center justify-between rounded-[14px] border border-line bg-surface-2/80 p-4 text-sm backdrop-blur">
                <span className="flex items-center gap-2 text-ink-2"><ShieldCheck className="size-4 text-green" />₦2.4B settled in escrow this week</span>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Ticker */}
      <Reveal delay={0.05}>
        <div className="card mt-4 overflow-hidden py-3">
          <Marquee>
            {assets.map((a) => {
              const up = a.change >= 0
              return (
                <Link key={a.sym} to={`/crypto/${a.sym}`} className="mx-6 flex items-center gap-2.5 text-sm">
                  <CoinIcon sym={a.sym} color={a.color} size={22} />
                  <span className="font-medium">{a.sym}</span>
                  <span className="num text-ink-2">${(prices[a.sym] ?? a.price).toLocaleString(undefined, { maximumFractionDigits: a.price > 100 ? 2 : 4 })}</span>
                  <span className={cn('flex items-center gap-0.5 text-xs num', up ? 'text-green' : 'text-red')}>{up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}{a.change.toFixed(2)}%</span>
                </Link>
              )
            })}
          </Marquee>
        </div>
      </Reveal>

      {/* Desks */}
      <Stagger className="mt-6 grid grid-cols-4 gap-4">
        {desks.map((d) => (
          <Item key={d.to}>
            <Link to={d.to} className="block h-full">
              <Spotlight className="card group flex h-full flex-col p-6">
                <IconBox icon={d.icon} tone={d.tone} size={44} />
                <h3 className="mt-5 font-display text-lg font-bold">{d.t}</h3>
                <p className="mt-1.5 flex-1 text-sm text-ink-2">{d.d}</p>
                <div className="mt-5 flex items-center justify-between text-[13px]">
                  <span className="text-ink-3">{d.stat}</span>
                  <ArrowRight className="size-4 text-gold transition-transform group-hover:translate-x-1" />
                </div>
              </Spotlight>
            </Link>
          </Item>
        ))}
      </Stagger>

      <div className="mt-6 split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-6">
          <Reveal>
            <Panel title="Top USDT offers" sub="Lowest rates from verified sellers" action={<Button variant="link" to="/p2p" iconRight={ArrowRight}>All offers</Button>} bodyClass="p-0">
              {topOffers.map((o) => {
                const s = sellerById(o.sellerId)
                return (
                  <Link key={o.id} to={`/p2p/buy/${o.id}`} className="flex items-center gap-4 border-t border-line px-6 py-4 transition-colors first:border-t-0 hover:bg-surface-2">
                    <Avatar name={s?.name ?? 'Seller'} size={40} online />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">{s?.name}{s?.verified && <Verified />}</div>
                      <div className="text-xs text-ink-3">{s?.orders.toLocaleString()} orders · {s?.completion}% · {o.methods.join(' · ')}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-display font-bold num">{ngn(o.rate)}</div>
                      <div className="text-xs text-ink-3 num">{ngn(o.min)} – {ngn(o.max)}</div>
                    </div>
                    <Button size="sm">Buy</Button>
                  </Link>
                )
              })}
            </Panel>
          </Reveal>
          <Reveal delay={0.05}>
            <Panel title="Highest rated agents" action={<Button variant="link" to="/agents" iconRight={ArrowRight}>Browse agents</Button>}>
              <div className="grid grid-cols-2 gap-3">
                {topAgents.map((a) => (
                  <Link key={a.id} to={`/agents/${a.id}`} className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 p-4 transition-colors hover:border-gold/40">
                    <Avatar name={a.name} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{a.name}</div>
                      <div className="truncate text-xs text-ink-3">{a.platforms.slice(0, 3).join(' · ')}</div>
                    </div>
                    <div className="text-right text-xs"><div className="font-semibold text-gold">★ {a.rating}</div><div className="text-ink-3">~{a.response} min</div></div>
                  </Link>
                ))}
              </div>
            </Panel>
          </Reveal>
        </div>

        <div className="space-y-6">
          <Reveal delay={0.1}>
            <Panel title={<span className="flex items-center gap-2"><Radio className="size-4 text-red" />Live now</span>} action={<Button variant="link" to="/live">See all</Button>} bodyClass="p-0">
              {live.map((r) => (
                <Link key={r.id} to={`/live/${r.id}`} className="flex items-center gap-3 border-t border-line px-5 py-3.5 transition-colors first:border-t-0 hover:bg-surface-2">
                  <span className="grid size-10 place-items-center rounded-[10px] font-display text-sm font-bold text-black" style={{ background: r.color }}>{r.initials}</span>
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{r.title}</div><div className="flex items-center gap-1.5 text-xs text-ink-3"><LiveDot />{r.listeners.toLocaleString()} listening</div></div>
                </Link>
              ))}
            </Panel>
          </Reveal>
          <Reveal delay={0.15}>
            <Panel title="USD reference rate">
              <div className="font-display text-3xl font-bold num">{ngn(NGN_PER_USD)}</div>
              <p className="mt-1 text-xs text-ink-3">Mid-market · updated every minute</p>
            </Panel>
          </Reveal>
          <Reveal delay={0.2}>
            <div className="card space-y-3.5 p-5 text-sm">
              {[
                { i: ShieldCheck, t: 'Escrow on every trade', s: 'Funds are locked until both sides confirm.' },
                { i: Zap, t: 'Average release in 4 min', s: 'Merchants are ranked by release speed.' },
                { i: Headphones, t: '24/7 dispute support', s: 'A real person reviews every case.' },
              ].map((x) => (
                <div key={x.t} className="flex gap-3"><x.i className="mt-0.5 size-4 shrink-0 text-gold" /><div><div className="font-medium">{x.t}</div><div className="text-[13px] text-ink-2">{x.s}</div></div></div>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </Page>
  )
}

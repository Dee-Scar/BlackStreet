import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Bitcoin, Handshake, TrendingUp, Clock, Users, Zap, Store, Star, CheckCircle2, Lock, Globe, Radio, Video, Mic, ChevronRight, MessageSquare, Receipt, Gift } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Badge, Button, IconBox, LinkMore, SectionHead, StatusBadge, Tag, Verified } from '@/components/ui'
import { NumberTicker, Spotlight, Stagger, Item, Reveal, Shine, LiveDot } from '@/components/fx'
import { agents } from '@/data/agents'
import { communities, scheduled } from '@/data/social'
import { noteIcon } from '@/pages/notifications/noteIcon'
import { ago, cn, ngn } from '@/lib/utils'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const user = useApp((s) => s.user)
  const txns = useApp((s) => s.txns)
  const notes = useApp((s) => s.notifications)
  const joined = useApp((s) => s.joined)
  const toggleJoin = useApp((s) => s.toggleJoin)
  const orders = useApp((s) => s.orders)
  const markRead = useApp((s) => s.markRead)
  const nav = useNavigate()
  useTitle('Home', `Welcome back, ${user.first}`)

  const active = orders.filter((o) => ['new', 'reserved', 'paid'].includes(o.status)).length + 4
  const metrics = [
    { label: 'Marketplace volume', value: 48.2, fmt: (n: number) => `₦${n.toFixed(1)}M`, icon: TrendingUp, delta: '+12.4%', tail: 'vs last month', tone: 'text-green' },
    { label: 'Active requests', value: active, fmt: (n: number) => Math.round(n).toString(), icon: Clock, delta: `${Math.max(1, active - 4)} pending`, tail: 'awaiting response', tone: 'text-gold' },
    { label: 'Communities joined', value: joined.length + 11, fmt: (n: number) => Math.round(n).toString(), icon: Users, delta: '2 new', tail: 'this week', tone: 'text-gold' },
    { label: 'Avg. settlement', value: 14, fmt: (n: number) => `~${Math.round(n)} min`, icon: Zap, delta: '-22%', tail: 'faster than Q3', tone: 'text-green' },
  ]
  const markets = [
    { icon: ArrowLeftRight, t: 'FX Exchange', s: '34 live offers', to: '/fx', tone: 'neutral' as const },
    { icon: Bitcoin, t: 'Crypto', s: '18 assets', to: '/crypto', tone: 'gold' as const },
    { icon: Handshake, t: 'Payment Agents', s: '126 verified', to: '/agents', tone: 'green' as const },
    { icon: Store, t: 'Merchants', s: 'All categories', to: '/marketplace', tone: 'blue' as const },
  ]
  const covers: Record<string, string> = { 'lagos-fx': '/img/c2.webp', 'afro-crypto': '/img/c3.webp', 'importers-guild': '/img/c4.webp' }
  const trending = communities.filter((c) => covers[c.id])

  return (
    <div className="space-y-6">
      {/* Hero */}
      <Reveal>
        <section className="card gold-glow relative overflow-hidden p-7 grain">
          <div aria-hidden className="pointer-events-none absolute -top-24 right-40 size-80 animate-float rounded-full bg-[radial-gradient(closest-side,#d5ad6226,transparent)]" />
          <div className="relative flex items-center gap-6">
            <div className="flex-1">
              <Badge tone="gold" className="tracking-[0.14em] text-[10px] uppercase">{user.tier >= 2 ? 'Verified account' : `Tier ${user.tier} account`} · Nigeria</Badge>
              <h2 className="mt-3 font-display text-[34px] font-bold tracking-[-0.02em]">{greeting()}, {user.first}</h2>
              <p className="mt-2 text-[15px] text-ink-2">Rates moved in your favour overnight. USD/NGN is up 1.2% across verified merchants.</p>
            </div>
            <div className="flex gap-2.5">
              {[{ i: ArrowLeftRight, t: 'Exchange FX', to: '/fx' }, { i: Bitcoin, t: 'Buy crypto', to: '/crypto' }, { i: Handshake, t: 'Find an agent', to: '/agents' }, { i: Receipt, t: 'Pay bills', to: '/bills' }, { i: Gift, t: 'Gift cards', to: '/giftcards' }].map((a) => (
                <Link key={a.t} to={a.to} className="group flex h-[76px] w-[112px] flex-col items-center justify-center gap-2 rounded-[12px] border border-line-strong bg-surface/70 text-[13px] font-semibold transition-all hover:-translate-y-0.5 hover:border-gold/60 hover:bg-gold/[0.06]">
                  <a.i className="size-5 text-gold transition-transform group-hover:scale-110" />{a.t}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

      <Stagger className="grid grid-cols-4 gap-4">
        {metrics.map((mt) => (
          <Item key={mt.label}>
            <Spotlight className="card h-full p-5">
              <div className="flex items-center justify-between text-sm text-ink-2">{mt.label}<IconBox icon={mt.icon} size={30} /></div>
              <NumberTicker value={mt.value} format={mt.fmt} className="mt-4 block font-display text-[32px] font-bold" />
              <p className="mt-2 text-xs text-ink-3"><span className={cn('font-semibold', mt.tone)}>↗ {mt.delta}</span>&nbsp; {mt.tail}</p>
            </Spotlight>
          </Item>
        ))}
      </Stagger>

      <div className="split grid grid-cols-[minmax(0,1fr)_360px] gap-6">
      {/* Left column */}
      <div className="min-w-0 space-y-9">
        <section>
          <SectionHead title="Marketplace" sub="Four regulated ways to move value" action={<LinkMore to="/marketplace">Explore</LinkMore>} />
          <Stagger className="grid grid-cols-4 gap-3">
            {markets.map((mk) => (
              <Item key={mk.t}>
                <Spotlight as="button" onClick={() => nav(mk.to)} className="card w-full p-4 hover:border-line-strong">
                  <IconBox icon={mk.icon} tone={mk.tone} size={34} />
                  <p className="mt-4 font-display text-[15px] font-semibold">{mk.t}</p>
                  <p className="text-xs text-ink-3">{mk.s}</p>
                </Spotlight>
              </Item>
            ))}
          </Stagger>
        </section>

        <section>
          <SectionHead title="Recommended agents" sub="Verified agents operating in Nigeria" action={<LinkMore to="/agents">View all</LinkMore>} />
          <Stagger className="grid grid-cols-3 gap-3">
            {agents.slice(0, 3).map((a, i) => (
              <Item key={a.id}>
                <Spotlight className="card h-full p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={a.name} size={42} online={a.online} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-display text-[15px] font-semibold"><span className="truncate">{a.name}</span><Verified compact /></p>
                      <p className="truncate text-xs text-ink-3">{a.handle} · {a.country}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-1.5">{(['Wise', 'PayPal', 'Payoneer', 'Skrill', 'Revolut', 'Zelle'].slice(i, i + 3)).map((p) => <Tag key={p}>{p}</Tag>)}</div>
                  <div className="mt-4 flex gap-3 text-xs text-ink-2">
                    <span className="flex items-center gap-1"><Star className="size-3.5 text-gold" />{a.rating} ({a.reviews})</span>
                    <span className="flex items-center gap-1"><CheckCircle2 className="size-3.5" />{a.funded.toLocaleString()} jobs</span>
                  </div>
                  <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                    <div><p className="text-[11px] text-ink-3">Agent fee from</p><p className="font-display text-lg font-bold">{(a.fee + 1.3).toFixed(1)}%</p></div>
                    <Button size="sm" to={`/agents/${a.id}`} className="group">View agent<Shine /></Button>
                  </div>
                </Spotlight>
              </Item>
            ))}
          </Stagger>
        </section>

        <section>
          <SectionHead title="Trending communities" sub="Where traders and importers compare notes" action={<LinkMore to="/communities">Discover</LinkMore>} />
          <Stagger className="grid grid-cols-3 gap-3">
            {trending.map((c) => {
              const isIn = joined.includes(c.id)
              return (
                <Item key={c.id}>
                  <div className="card group h-full overflow-hidden transition-colors hover:border-line-strong">
                    <Link to={`/communities/${c.id}`} className="block h-[116px] overflow-hidden">
                      <img src={covers[c.id]} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                    </Link>
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <Link to={`/communities/${c.id}`} className="font-display text-[17px] font-semibold hover:text-gold">{c.name}</Link>
                        {c.private ? <Lock className="size-4 text-gold" /> : <Globe className="size-4 text-gold" />}
                      </div>
                      <p className="mt-1 text-xs text-ink-3">{c.category} · {c.members.toLocaleString()} members · {c.online} online</p>
                      <p className="mt-3 line-clamp-3 text-sm text-ink-2">{c.desc}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5">
                        <p className="text-sm">{c.price ? <><span className="font-display font-bold text-gold">{ngn(c.price, 0)}</span> <span className="text-xs text-ink-3">/month</span></> : <><span className="font-display font-bold text-green">Free</span> <span className="text-xs text-ink-3">to join</span></>}</p>
                        <Button size="sm" variant={isIn ? 'outline' : 'secondary'} onClick={() => { toggleJoin(c.id); toast.success(isIn ? `Left ${c.name}` : `Joined ${c.name}`) }}>{isIn ? 'Joined' : 'Join'}</Button>
                      </div>
                    </div>
                  </div>
                </Item>
              )
            })}
          </Stagger>
        </section>
      </div>

      {/* Right column */}
      <div className="space-y-6">
        <Reveal>
          <section className="card overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-4 py-3.5"><h3 className="font-display font-semibold">Upcoming live sessions</h3><LinkMore to="/live">All</LinkMore></header>
            <div className="space-y-2 p-3">
              {scheduled.map((s, i) => (
                <Link key={s.id} to="/live" className="flex items-center gap-3 rounded-[10px] bg-surface-2 p-3 transition-colors hover:bg-surface-3">
                  <IconBox icon={i === 0 ? Radio : i === 1 ? Video : Mic} tone={i === 0 ? 'red' : 'neutral'} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{s.title}</p>
                    <p className="truncate text-[11px] text-ink-3">{s.group} · {s.when}</p>
                  </div>
                  {s.live ? <Badge tone="red" className="text-[10px]"><LiveDot className="size-1.5" />LIVE</Badge> : <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] text-ink-3">{s.going} going</span>}
                </Link>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal delay={0.05}>
          <section className="card overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-4 py-3.5"><h3 className="font-display font-semibold">Notifications</h3><button onClick={() => { markRead(); toast.success('All caught up') }} className="text-[13px] font-semibold text-gold">Mark all read</button></header>
            <div className="p-2">
              {notes.slice(0, 3).map((n) => {
                const { icon: I, cls } = noteIcon(n.kind)
                return (
                  <button key={n.id} onClick={() => { markRead(n.id); if (n.to) nav(n.to) }} className="flex w-full gap-3 rounded-[10px] p-2.5 text-left transition-colors hover:bg-surface-2">
                    <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', cls)}><I className="size-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{n.title}</span><span className="line-clamp-2 text-xs text-ink-3">{n.body}</span></span>
                    <span className="flex flex-col items-end gap-1 text-[11px] text-ink-3">{ago(n.at)}{!n.read && <span className="size-1.5 rounded-full bg-gold" />}</span>
                  </button>
                )
              })}
            </div>
          </section>
        </Reveal>

        <Reveal delay={0.1}>
          <section className="card overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-4 py-3.5"><h3 className="font-display font-semibold">Recent activity</h3><LinkMore to="/wallet/history">History</LinkMore></header>
            <div className="space-y-2 p-3">
              {txns.slice(0, 4).map((t) => (
                <Link key={t.id} to={`/wallet/history/${t.id}`} className="group flex items-center gap-3 rounded-[10px] border border-line p-3 transition-colors hover:border-line-strong hover:bg-surface-2">
                  <IconBox icon={t.kind === 'agent' ? Handshake : t.kind === 'crypto' ? Bitcoin : t.kind === 'sub' ? Users : t.kind === 'transfer' ? ArrowLeftRight : MessageSquare} tone="neutral" size={34} className="rounded-full" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="truncate font-mono text-[10px] text-ink-3">{t.id}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-display text-sm font-semibold num">{ngn(Math.abs(t.amount), 0)}</span>
                    <StatusBadge status={t.status} className="max-w-[150px] truncate text-[10px]" />
                  </div>
                  <ChevronRight className="size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </section>
        </Reveal>
      </div>
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { m } from 'motion/react'
import { Share2, PenLine, ShieldCheck, Zap, Clock, Award, Star, BadgeCheck, Trophy, Users, Gavel, CalendarDays, MapPin, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Badge, Button, Empty, IconBox, Modal, Panel, Field, Tabs, type Tone, Textarea, Verified } from '@/components/ui'
import { NumberTicker, Page, Reveal, Stagger, Item, GridBackdrop, Spotlight } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { communities } from '@/data/social'
import { cn, copy, fmtDate, ngn } from '@/lib/utils'

const ORDER_TONE: Record<string, Tone> = { new: 'amber', reserved: 'amber', paid: 'blue', completed: 'green', cancelled: 'neutral', disputed: 'red', refunded: 'blue' }

type Tab = 'trades' | 'offers' | 'reviews' | 'communities'

const reviews = [
  { name: 'Tari Daniels', stars: 5, text: 'Released within minutes. Clear communication the whole way through.', at: 2 },
  { name: 'Nkem Obi', stars: 5, text: 'Smooth trade, payment arrived exactly as described. Would trade again.', at: 5 },
  { name: 'Chidi Eze', stars: 5, text: 'Very professional. Answered quickly when I had a question about the reference.', at: 9 },
  { name: 'Yemi Ade', stars: 4, text: 'Good trade. Took a little longer than usual but everything went well.', at: 16 },
]

export default function Profile() {
  const user = useApp((s) => s.user)
  const orders = useApp((s) => s.orders)
  const myOffers = useApp((s) => s.myOffers)
  const joined = useApp((s) => s.joined)
  const setUser = useApp((s) => s.setUser)
  const [tab, setTab] = useState<Tab>('trades')
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState({ name: user.name, handle: user.handle, bio: 'P2P trader · USDT ↔ NGN · fast releases, 9am–10pm WAT' })
  const [bio, setBio] = useState(draft.bio)
  useTitle('Profile', 'How other traders see you')

  const done = orders.filter((o) => o.status === 'completed').length
  const trades = 128 + done
  const myComms = communities.filter((c) => joined.includes(c.id))
  const sorted = useMemo(() => [...orders].sort((a, b) => b.createdAt - a.createdAt), [orders])

  const stats = [
    { label: 'Trades completed', value: trades, fmt: (n: number) => Math.round(n).toLocaleString(), icon: Trophy },
    { label: 'Completion rate', value: 98.4, fmt: (n: number) => n.toFixed(1) + '%', icon: BadgeCheck },
    { label: 'Average release', value: 4, fmt: (n: number) => Math.round(n) + ' min', icon: Zap },
    { label: 'Reputation', value: 4.96, fmt: (n: number) => n.toFixed(2), icon: Star },
    { label: 'Disputes', value: 1, fmt: (n: number) => Math.round(n) + ' open', icon: Gavel },
  ]

  return (
    <Page>
      {/* Banner */}
      <Reveal>
        <section className="card relative overflow-hidden">
          <div className="relative h-36 overflow-hidden bg-[radial-gradient(120%_140%_at_10%_0%,#d5ad6240,transparent_55%),radial-gradient(80%_120%_at_100%_100%,#24c78a22,transparent_60%)]">
            <GridBackdrop />
          </div>
          <div className="flex items-end justify-between gap-6 px-8 pb-7">
            <div className="-mt-12 flex items-end gap-5">
              <m.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="rounded-full bg-bg p-1.5 ring-2 ring-gold/60">
                <Avatar name={user.name} size={96} online />
              </m.div>
              <div className="pb-1">
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display text-[26px] font-bold tracking-tight">{user.name}</h1>
                  {user.kyc === 'approved' && <Verified />}
                  <Badge tone="gold" icon={Award}>Tier {user.tier}</Badge>
                </div>
                <div className="mt-1 flex items-center gap-4 text-sm text-ink-2">
                  <span className="font-mono">{user.handle}</span>
                  <span className="flex items-center gap-1.5"><MapPin className="size-3.5" />Lagos, NG</span>
                  <span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />Joined Mar 2024</span>
                  <span className="flex items-center gap-1.5"><Clock className="size-3.5" />Usually replies in 2 min</span>
                </div>
                <p className="mt-2 max-w-xl text-sm text-ink-2">{bio}</p>
              </div>
            </div>
            <div className="flex gap-2.5">
              <Button variant="secondary" icon={Share2} onClick={() => { copy(`https://blackstreet.app/u/${user.handle.replace('@', '')}`); toast.success('Profile link copied') }}>Share</Button>
              <Button icon={PenLine} onClick={() => setEdit(true)}>Edit profile</Button>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Stats */}
      <Stagger className="mt-6 grid grid-cols-5 gap-4">
        {stats.map((s) => (
          <Item key={s.label}>
            <Spotlight className="card p-5">
              <div className="flex items-center justify-between text-ink-3"><span className="text-[13px] text-ink-2">{s.label}</span><s.icon className="size-4" /></div>
              <NumberTicker value={s.value} format={s.fmt} className="mt-3 block font-display text-2xl font-bold num" />
            </Spotlight>
          </Item>
        ))}
      </Stagger>

      <div className="mt-6 split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <Reveal>
          <Panel bodyClass="p-0">
            <div className="px-6 pt-4">
              <Tabs id="profile-tabs" value={tab} onChange={setTab} tabs={[
                { value: 'trades', label: 'Recent trades' },
                { value: 'offers', label: `My offers (${myOffers.length})` },
                { value: 'reviews', label: 'Reviews' },
                { value: 'communities', label: 'Communities' },
              ]} />
            </div>

            {tab === 'trades' && (
              sorted.length === 0 ? <Empty title="No trades yet" action={<Button to="/p2p">Browse offers</Button>} /> : (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-ink-3">
                    <th className="px-6 py-3 font-medium">Order</th><th className="font-medium">Counterparty</th><th className="font-medium">Amount</th><th className="font-medium">Date</th><th className="px-6 text-right font-medium">Status</th>
                  </tr></thead>
                  <tbody>
                    {sorted.slice(0, 8).map((o) => {
                      const cp = sellerById(o.sellerId)
                      const buy = o.role === 'buyer'
                      return (
                        <tr key={o.id} className="border-t border-line transition-colors hover:bg-surface-2">
                          <td className="px-6 py-3.5">
                            <Link to={buy ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`} className="flex items-center gap-3">
                              <IconBox icon={buy ? ArrowDownLeft : ArrowUpRight} tone={buy ? 'green' : 'gold'} size={32} />
                              <span><span className="block font-medium">{buy ? 'Bought' : 'Sold'} {o.qty.toLocaleString()} USDT</span><span className="font-mono text-xs text-ink-3">{o.id}</span></span>
                            </Link>
                          </td>
                          <td><span className="flex items-center gap-2"><Avatar name={cp?.name ?? 'Trader'} size={24} />{cp?.name ?? 'Trader'}</span></td>
                          <td className="num">{ngn(o.ngn)}</td>
                          <td className="text-ink-2">{fmtDate(o.createdAt)}</td>
                          <td className="px-6 text-right"><Badge tone={ORDER_TONE[o.status]}>{o.status[0].toUpperCase() + o.status.slice(1)}</Badge></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )
            )}

            {tab === 'offers' && (
              myOffers.length === 0 ? <Empty title="You haven’t published an offer" action={<Button to="/p2p/offers/new">Create offer</Button>}>Offers you publish show up here for other traders.</Empty> : (
                <div className="divide-y divide-line">
                  {myOffers.map((o) => (
                    <div key={o.id} className="flex items-center justify-between px-6 py-4">
                      <div><div className="font-medium">{o.side === 'sell' ? 'Selling' : 'Buying'} USDT · {ngn(o.rate)}/USDT</div><div className="text-xs text-ink-3">{o.methods?.join(' · ')}</div></div>
                      <Badge tone="green" pulse>Live</Badge>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'reviews' && (
              <Stagger className="divide-y divide-line">
                {reviews.map((r) => (
                  <Item key={r.name} className="flex gap-4 px-6 py-4">
                    <Avatar name={r.name} size={36} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between"><span className="font-medium">{r.name}</span><span className="text-xs text-ink-3">{r.at} days ago</span></div>
                      <div className="mt-0.5 flex gap-0.5">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn('size-3.5', i < r.stars ? 'fill-gold text-gold' : 'text-line-strong')} />)}</div>
                      <p className="mt-1.5 text-sm text-ink-2">{r.text}</p>
                    </div>
                  </Item>
                ))}
              </Stagger>
            )}

            {tab === 'communities' && (
              myComms.length === 0 ? <Empty icon={Users} title="No communities yet" action={<Button to="/communities">Explore communities</Button>} /> : (
                <div className="grid grid-cols-2 gap-3 p-6">
                  {myComms.map((c) => (
                    <Link key={c.id} to={`/communities/${c.id}`} className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 p-4 transition-colors hover:border-gold/40">
                      <Avatar name={c.name} size={40} />
                      <span><span className="block font-medium">{c.name}</span><span className="text-xs text-ink-3">{c.members.toLocaleString()} members</span></span>
                    </Link>
                  ))}
                </div>
              )
            )}
          </Panel>
        </Reveal>

        <div className="flex flex-col gap-6">
          <Reveal delay={0.05}>
            <Panel title="Trust & badges">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: ShieldCheck, t: 'Identity verified', ok: user.kyc === 'approved' },
                  { icon: Zap, t: 'Fast releaser', ok: true },
                  { icon: Trophy, t: '100+ trades', ok: true },
                  { icon: BadgeCheck, t: '2FA enabled', ok: user.twoFA },
                ].map((b) => (
                  <div key={b.t} className={cn('flex items-center gap-2.5 rounded-[12px] border p-3 text-[13px]', b.ok ? 'border-gold/30 bg-gold-soft text-ink' : 'border-line text-ink-3')}>
                    <b.icon className={cn('size-4', b.ok ? 'text-gold' : '')} />{b.t}
                  </div>
                ))}
              </div>
              {user.kyc !== 'approved' && <Button variant="outline" block className="mt-4" to="/verification">Verify identity to earn a badge</Button>}
            </Panel>
          </Reveal>
          <Reveal delay={0.1}>
            <Panel title="What traders say">
              <div className="flex items-end gap-3">
                <span className="font-display text-5xl font-bold">4.96</span>
                <span className="pb-2 text-sm text-ink-2">from 212 ratings</span>
              </div>
              <div className="mt-4 space-y-2">
                {[[5, 92], [4, 6], [3, 1], [2, 1], [1, 0]].map(([s, p]) => (
                  <div key={s} className="flex items-center gap-3 text-xs text-ink-2">
                    <span className="w-3">{s}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                      <m.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} whileInView={{ width: `${p}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
                    </div>
                    <span className="w-8 text-right num">{p}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Fast release', 'Clear instructions', 'Polite', 'Reliable'].map((t) => <Badge key={t}>{t}</Badge>)}
              </div>
            </Panel>
          </Reveal>
        </div>
      </div>

      <Modal open={edit} onClose={() => setEdit(false)}>
        <h3 className="font-display text-lg font-bold">Edit profile</h3>
        <p className="mt-1 text-sm text-ink-2">This is what other traders see on your offers and orders.</p>
        <div className="mt-5 space-y-4">
          <Field label="Display name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <Field label="Username" value={draft.handle} onChange={(e) => setDraft({ ...draft, handle: '@' + e.target.value.replace(/^@+/, '').replace(/\s/g, '') })} />
          <Textarea label="Bio" rows={3} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>
          <Button disabled={!draft.name.trim()} onClick={() => { setUser({ name: draft.name.trim(), first: draft.name.trim().split(' ')[0], handle: draft.handle }); setBio(draft.bio); setEdit(false); toast.success('Profile updated') }}>Save changes</Button>
        </div>
      </Modal>
    </Page>
  )
}

import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { MapPin, CalendarDays, Clock, MessageSquare, ShieldCheck, Crown, IdCard, Building2, Mail, Smartphone, Video, CheckCircle2, CircleDashed, Check, ThumbsUp, Info, UserX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Avatar, BackLink, Badge, Button, Empty, LinkMore, Notice, Panel, Row, Verified } from '@/components/ui'
import { NumberTicker, Reveal, Stagger, Item, Shine, Spotlight } from '@/components/fx'
import { feedback, offers, sellerById, tradeTerms } from '@/data/p2p'
import { ngn } from '@/lib/utils'

export default function SellerProfile() {
  const { id = '' } = useParams()
  const s = sellerById(id)
  const nav = useNavigate()
  useTitle('Seller profile', s ? `${s.name} · ${s.verified ? 'verified seller' : 'seller'}` : 'Not found')
  if (!s) return <div className="card"><Empty icon={UserX} title="Seller not found" action={<Button to="/p2p">Back to marketplace</Button>} /></div>
  const mine = offers.filter((o) => o.sellerId === s.id)
  const sellOffer = mine.find((o) => o.side === 'sell') ?? mine[0]

  return (
    <div>
      <BackLink to="/p2p">Back to P2P marketplace</BackLink>
      <Reveal>
        <section className="card gold-glow mb-5 p-6">
          <div className="flex items-start gap-5">
            <Avatar name={s.name} size={68} className="rounded-[14px]" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><h2 className="font-display text-[28px] font-bold">{s.name}</h2>{s.verified && <Verified />}{s.gold && <Badge tone="gold" icon={Crown}>Gold merchant</Badge>}</div>
              <p className="mt-1.5 flex gap-4 text-[13px] text-ink-3"><span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{s.location}</span><span className="flex items-center gap-1.5"><CalendarDays className="size-3.5" />Member since {s.since}</span><span className="flex items-center gap-1.5"><Clock className="size-3.5" />Online now</span></p>
            </div>
            <div className="flex gap-2.5">
              <Button variant="outline" icon={MessageSquare} to="/messages">Message</Button>
              {sellOffer && <Button icon={ShieldCheck} className="group" onClick={() => nav(`/p2p/buy/${sellOffer.id}`)}>{sellOffer.side === 'sell' ? 'Buy' : 'Sell'} USDT<Shine /></Button>}
            </div>
          </div>
          <Stagger className="mt-6 grid grid-cols-5 gap-3">
            {[
              [<NumberTicker value={s.orders} />, 'Completed orders', ''],
              [<NumberTicker value={s.completion} format={(n) => n.toFixed(1) + '%'} />, 'Completion rate', 'text-green'],
              [s.release, 'Average release time', ''],
              [<><NumberTicker value={s.rating} format={(n) => n.toFixed(2)} /> / 5</>, 'Buyer rating', 'text-gold'],
              ['0', 'Open disputes', ''],
            ].map(([v, l, c], i) => (
              <Item key={i}><div className="rounded-[12px] border border-line bg-surface/70 px-4 py-3"><p className={`font-display text-[22px] font-bold ${c}`}>{v}</p><p className="text-xs text-ink-3">{l as string}</p></div></Item>
            ))}
          </Stagger>
        </section>
      </Reveal>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Active offers from this seller" bodyClass="space-y-3">
            {mine.map((o) => (
              <Spotlight key={o.id} as="button" onClick={() => nav(`/p2p/buy/${o.id}`)} className="grid w-full grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.4fr)] items-center gap-4 rounded-[12px] border border-line bg-surface-2 px-4 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Avatar name={s.name} size={36} /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold">{s.name}<Verified /></p><p className="text-xs text-ink-3">{s.orders.toLocaleString()} orders · <span className="text-green">{s.completion}%</span> · {s.release}</p></div></div>
                <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">RATE · {o.side === 'sell' ? 'YOU BUY' : 'YOU SELL'}</p><p className="font-display text-xl font-bold text-gold">{ngn(o.rate)}</p></div>
                <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">ORDER LIMITS</p><p className="text-sm font-medium">{ngn(o.min, 0)} – {ngn(o.max, 0)}</p><p className="text-xs text-ink-3">{o.available.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT {o.side === 'sell' ? 'available' : 'wanted'}</p></div>
              </Spotlight>
            ))}
          </Panel>
          <Panel title="Trade terms" sub="Set by the seller — read before opening an order">
            <ul className="space-y-3">{tradeTerms.map((t) => <li key={t} className="flex gap-3 text-sm text-ink-2"><Check className="mt-0.5 size-4 shrink-0 text-gold" />{t}</li>)}</ul>
          </Panel>
          <Panel title="Recent buyer feedback" sub="Last 30 days" action={<LinkMore onClick={() => toast('Showing the latest reviews')}>View all</LinkMore>}>
            {feedback.map((f) => (
              <div key={f.name} className="border-b border-line py-4 first:pt-0 last:border-0 last:pb-0">
                <div className="flex items-center gap-3"><Avatar name={f.name} size={28} /><span className="text-sm font-semibold">{f.name}</span><span className="text-xs text-ink-3">{f.when}</span><Badge tone="green" icon={ThumbsUp} className="ml-auto">Positive</Badge></div>
                <p className="mt-2.5 text-sm text-ink-2">{f.text}</p>
              </div>
            ))}
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Verification" bodyClass="space-y-3">
            {[[IdCard, 'Government ID verified', true], [Building2, `Registered business (${s.rc ?? 'RC pending'})`, !!s.rc], [Mail, 'Email verified', true], [Smartphone, 'Phone verified', true], [Video, 'Video verification', false]].map(([I, t, ok]) => {
              const Ic = I as typeof IdCard
              return <div key={t as string} className="flex items-center gap-3 text-sm"><Ic className="size-4 text-ink-3" /><span className={ok ? 'text-ink' : 'text-ink-3'}>{t as string}</span>{ok ? <CheckCircle2 className="ml-auto size-4 text-green" /> : <CircleDashed className="ml-auto size-4 text-ink-3" />}</div>
            })}
          </Panel>
          <Panel title="Reputation detail">
            <Row label="Orders (30 days)" value={s.orders30} />
            <Row label="Completion rate" value={`${s.completion}%`} valueClass="text-green" />
            <Row label="Cancelled by seller" value={s.cancelled} valueClass="text-amber" />
            <Row label="Disputes opened" value={s.disputesOpened} />
            <Row label="Disputes lost" value={s.disputesLost} valueClass={s.disputesLost ? 'text-red' : 'text-green'} />
            <Row label="Average release time" value={s.releaseExact} />
          </Panel>
          <Notice icon={Info} title="Reputation is not a guarantee">A strong history lowers risk but does not remove it. Escrow protection, not reputation, is what secures your order.</Notice>
        </div>
      </div>
    </div>
  )
}

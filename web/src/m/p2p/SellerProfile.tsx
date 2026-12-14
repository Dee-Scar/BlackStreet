import { useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowRight, ChevronRight, Flag, MessageCircle, ShieldCheck, Zap, Award, SearchX, Star } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, Verified } from '@/components/ui'
import { MBottomAction, MHeader, MIconBtn } from '@/components/mobile'
import { feedback, offers, sellerById } from '@/data/p2p'
import { ngn } from '@/lib/utils'
import { mBtn } from './shared'

export default function MSellerProfile() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const s = sellerById(id)
  useTitle(s?.name ?? 'Merchant')
  if (!s) return (
    <div>
      <MHeader back title="Merchant" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Merchant not found</p></div>
    </div>
  )
  const mine = offers.filter((o) => o.sellerId === s.id)
  const sells = mine.filter((o) => o.side === 'sell')
  const primary = sells[0] ?? mine[0]
  const maxOrder = Math.max(...mine.map((o) => o.max), 0)
  const compact = (n: number) => n >= 1e6 ? `₦${+(n / 1e6).toFixed(1)}m` : `₦${Math.round(n / 1e3)}k`
  const review = feedback[0]!

  return (
    <div>
      <MHeader back title="Merchant" right={<MIconBtn icon={Flag} label="Report merchant" className="border-0 bg-transparent" onClick={() => toast('Report sent', { description: 'Our trust team will review this merchant.' })} />} />

      <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[18px] border border-line bg-surface p-4">
        <div className="flex items-center gap-3.5">
          <Avatar name={s.name} size={52} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-display text-[19px] font-bold"><span className="truncate">{s.name}</span>{s.verified && <Verified compact />}</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-3"><span className="size-1.5 shrink-0 rounded-full bg-green" /><span className="font-semibold text-green">Online now</span> · Merchant since {s.since.split(' ').pop()}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-4">
          {[[s.orders.toLocaleString(), 'Trades'], [`${s.completion}%`, 'Completion'], [s.release.replace('~', ''), 'Avg release'], [compact(maxOrder), 'Max order']].map(([v, l]) => (
            <div key={l}><p className="font-display text-[15px] font-bold num">{v}</p><p className="mt-0.5 text-[11px] text-ink-3">{l}</p></div>
          ))}
        </div>
      </m.section>

      <div className="mt-3 flex flex-wrap gap-2">
        {[[ShieldCheck, 'Escrow pro'], [Zap, 'Fast release'], [Award, s.gold ? 'Top 1%' : 'Top 10%']].map(([I, l]) => {
          const Icon = I as typeof ShieldCheck
          return <span key={l as string} className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface-2 px-3 py-1.5 text-xs font-medium"><Icon className="size-3.5 text-gold" />{l as string}</span>
        })}
      </div>

      <h2 className="mt-5 mb-3 font-display text-[17px] font-bold">Active offers</h2>
      <div className="space-y-2.5">
        {mine.map((o) => (
          <button key={o.id} type="button" onClick={() => nav(`/p2p/buy/${o.id}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3.5 text-left active:bg-surface-2">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">{o.side === 'sell' ? 'Sell' : 'Buy'} {o.asset}</span>
              <span className="block text-xs text-ink-3">Limits {compact(o.min)} – {compact(o.max)}</span>
            </span>
            <span className={o.side === 'sell' ? 'font-display text-[15px] font-bold text-gold num' : 'font-display text-[15px] font-bold text-ink num'}>{ngn(o.rate)}</span>
            <ChevronRight className="size-4 text-ink-3" />
          </button>
        ))}
      </div>

      <div className="mt-3 rounded-[14px] border border-line bg-surface p-4">
        <div className="flex items-center gap-2.5">
          <Avatar name={review.name} size={28} />
          <p className="flex-1 text-sm font-semibold">{review.name}</p>
          <span className="flex gap-0.5 text-gold">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-3.5" fill={i < Math.round(s.rating) ? 'currentColor' : 'none'} />)}</span>
        </div>
        <p className="mt-2.5 text-[13px] leading-relaxed text-ink-2">“{review.text}”</p>
      </div>

      <MBottomAction>
        <button type="button" className={mBtn.ghost} onClick={() => nav(`/messages?t=${s.id}`)}><MessageCircle className="size-[18px]" />Message</button>
        <button type="button" className={mBtn.gold} disabled={!primary} onClick={() => primary && nav(`/p2p/buy/${primary.id}`)}><ArrowRight className="size-[18px]" />{primary?.side === 'buy' ? 'Sell' : 'Buy'} {primary?.asset ?? 'USDT'}</button>
      </MBottomAction>
    </div>
  )
}

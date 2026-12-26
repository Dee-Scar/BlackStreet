import { useNavigate, useSearchParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowRight, CircleCheck, ScanSearch, ShieldCheck, ShoppingBag, Tag, Ticket } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useServices, BRANDS } from '@/store/services'
import { cn, ngn } from '@/lib/utils'
import { BrandMark } from '@/m/giftcards/Hub'

type Mode = 'buy' | 'sell'
const VERIFY_MIN = 8

/** 15.1 — Gift cards · Marketplace (desktop) */
export default function GiftHubDesktop() {
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const mode: Mode = sp.get('mode') === 'sell' ? 'sell' : 'buy'
  const orders = useServices((s) => s.giftOrders)
  useTitle('Gift cards', 'Buy, sell and redeem · selling is escrow protected')
  const tabs: [Mode | 'redeem', string, typeof Tag][] = [['buy', 'Buy', ShoppingBag], ['sell', 'Sell', Tag], ['redeem', 'Redeem', Ticket]]
  const open = (id: string) => nav(mode === 'buy' ? `/giftcards/buy/${encodeURIComponent(id)}` : `/giftcards/sell?brand=${encodeURIComponent(id)}`)

  return (
    <div>
      <div className="mb-5 flex items-center gap-2.5">
        {tabs.map(([k, l, I]) => (
          <button key={k} type="button" onClick={() => (k === 'redeem' ? nav('/giftcards/redeem') : setSp(k === 'buy' ? {} : { mode: k }))}
            className={cn('flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors', mode === k ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface text-ink-2 hover:border-ink-3')}><I className="size-4" />{l}</button>
        ))}
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-gold/10 px-3.5 py-2 text-xs font-semibold text-gold"><ShieldCheck className="size-3.5" />Selling is escrow protected · simulated</span>
      </div>

      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="min-w-0">
          <h2 className="font-display text-[24px] font-bold">{mode === 'buy' ? 'Browse gift cards' : 'Sell a gift card'}</h2>
          <p className="mt-1 text-sm text-ink-3">{mode === 'buy' ? 'Buy digital codes instantly from your wallet, or sell a card you already own at today’s rate.' : 'Pick the brand on your card. We verify the balance before escrow releases your naira.'}</p>
          <div className="mt-5 grid grid-cols-4 gap-3">
            {BRANDS.map((b, i) => (
              <m.button key={b.id} type="button" onClick={() => open(b.id)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="card p-4 text-left transition-colors hover:border-gold/50">
                <BrandMark id={b.id} size={36} />
                <p className="mt-3 font-display text-[16px] font-semibold">{b.id}</p>
                <div className="mt-3 space-y-1 border-t border-line pt-3 text-xs">
                  <p className={cn('flex justify-between', mode === 'buy' ? 'text-ink' : 'text-ink-3')}><span className="text-ink-3">Buy</span><span className="font-mono font-semibold">{ngn(b.buy, 0)}</span></p>
                  <p className={cn('flex justify-between', mode === 'sell' ? 'text-gold' : 'text-gold/80')}><span className="text-ink-3">Sell</span><span className="font-mono font-semibold">{ngn(b.sell, 0)}</span></p>
                </div>
              </m.button>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-3">Rates are naira per $1 of card value for US cards. Other countries pay about 7% less.</p>
        </div>

        <div className="space-y-4">
          <section className="card gold-glow border-gold/50 p-5">
            <h3 className="font-display text-[17px] font-semibold">Sell a card now</h3>
            <p className="mt-1.5 text-[13px] text-ink-3">Upload the card, we verify the balance, escrow releases your naira.</p>
            <button type="button" onClick={() => nav('/giftcards/sell')} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-gold font-display text-sm font-semibold text-on-gold hover:bg-[#e2bd75]"><ArrowRight className="size-4" />Start a sale</button>
          </section>
          <section className="card px-5 pt-4 pb-1">
            <h3 className="border-b border-line pb-3 font-display text-[16px] font-semibold">Your open orders</h3>
            {orders.length === 0 && <p className="py-5 text-center text-sm text-ink-3">Cards you sell show up here while they’re verified.</p>}
            {orders.slice(0, 4).map((o, i) => {
              const v = o.status === 'verifying'
              const left = Math.max(1, VERIFY_MIN - Math.round((Date.now() - o.createdAt) / 60_000))
              return (
                <button key={o.id} type="button" onClick={() => nav(`/giftcards/orders/${o.id}`)} className={cn('flex w-full items-center gap-3 py-3 text-left', i > 0 && 'border-t border-line')}>
                  <span className={cn('grid size-9 place-items-center rounded-[9px]', v ? 'bg-amber/12 text-amber' : 'bg-green/12 text-green')}>{v ? <ScanSearch className="size-4" /> : <CircleCheck className="size-4" />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{o.brand} {o.country === 'United States' ? 'USA' : o.country} · ${o.usd}</span><span className={cn('block text-xs', v ? 'text-amber' : 'text-green')}>{v ? `Verifying · ${left} min left` : 'Escrow released'}</span></span>
                  <span className="font-semibold num">{ngn(o.ngn, 0)}</span>
                </button>
              )
            })}
          </section>
          <section className="card p-5">
            <h3 className="font-display text-[16px] font-semibold">How selling is protected</h3>
            <ol className="mt-3 space-y-3">
              {['Buyer’s naira is reserved by an authorised financial partner', 'We verify the card balance with the brand', 'Escrow releases to your wallet on success', 'If the card fails, the buyer is refunded automatically'].map((t, i) => (
                <li key={t} className="flex gap-3 text-[13px] text-ink-2"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-gold/12 text-[11px] font-bold text-gold">{i + 1}</span>{t}</li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}

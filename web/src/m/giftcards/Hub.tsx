import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ClipboardList, Gift, ShieldCheck, Ticket } from 'lucide-react'
import { MHeader, MIconBtn, MSection, MSheet, MSwitch } from '@/components/mobile'
import { StatusBadge } from '@/components/ui'
import { useTitle } from '@/store/shell'
import { useServices, BRANDS } from '@/store/services'
import { cn, fmtDate, ngn } from '@/lib/utils'

type Mode = 'buy' | 'sell' | 'redeem'

export function BrandMark({ id, size = 36 }: { id: string; size?: number }) {
  const b = BRANDS.find((x) => x.id === id) ?? BRANDS[0]!
  return (
    <span className="grid shrink-0 place-items-center rounded-[10px] bg-surface-3 font-display font-bold" style={{ width: size, height: size, color: b.c, fontSize: size * 0.33 }}>{b.ini}</span>
  )
}

/** M42.1 — Gift cards hub */
export default function GiftHub() {
  useTitle('Gift cards')
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const mode = (sp.get('mode') as Mode) || 'buy'
  const { giftOrders, purchases } = useServices()
  const [orders, setOrders] = useState(false)
  const [all, setAll] = useState(false)
  const rates = [...BRANDS].sort((a, b) => b.sell - a.sell).slice(0, all ? BRANDS.length : 3)

  const pickBrand = (id: string) => nav(mode === 'sell' ? `/giftcards/sell?brand=${encodeURIComponent(id)}` : `/giftcards/buy/${encodeURIComponent(id)}`)
  const setMode = (v: Mode) => (v === 'redeem' ? nav('/giftcards/redeem') : setSp({ mode: v }, { replace: true }))

  return (
    <div>
      <MHeader title="Gift cards" right={<MIconBtn icon={ClipboardList} label="My gift card orders" dot={giftOrders.some((o) => o.status === 'verifying')} onClick={() => setOrders(true)} />} />
      <MSwitch options={[{ value: 'buy', label: 'Buy' }, { value: 'sell', label: 'Sell' }, { value: 'redeem', label: 'Redeem' }]} value={mode} onChange={setMode} />
      <p className="mt-3 flex items-center gap-2 text-[12.5px] text-gold"><ShieldCheck className="size-4 shrink-0" />{mode === 'sell' ? 'Selling is escrow protected · simulated in this prototype' : 'Codes delivered instantly to your wallet · simulated'}</p>

      <p className="mt-4 mb-2.5 text-[11px] font-semibold tracking-[0.14em] text-ink-3">{mode === 'sell' ? 'PICK A CARD TO SELL' : 'POPULAR BRANDS'}</p>
      <div className="grid grid-cols-4 gap-2.5">
        {BRANDS.map((b, i) => (
          <m.button key={b.id} type="button" onClick={() => pickBrand(b.id)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileTap={{ scale: 0.95 }}
            className="flex flex-col items-center gap-2 rounded-[14px] border border-line bg-surface py-3 text-[12px] font-medium">
            <BrandMark id={b.id} />
            <span className="w-full truncate px-1 text-center">{b.id}</span>
          </m.button>
        ))}
      </div>

      <MSection title={mode === 'sell' ? 'Today’s sell rates' : 'Today’s buy rates'} action={all ? 'Top rates' : 'All rates'} onAction={() => setAll(!all)}>
        <div className="space-y-2.5">
          {rates.map((b) => (
            <button key={b.id} type="button" onClick={() => pickBrand(b.id)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left active:bg-surface-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-gold"><Gift className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{b.id} USA · ecode</span><span className="block text-xs text-ink-3">Min $25 · {mode === 'sell' ? 'settles in 12 min' : 'instant delivery'}</span></span>
              <span className="text-right">
                <span className="block font-display text-[15px] font-bold num">{ngn(mode === 'sell' ? b.sell : b.buy, 0)} / $1</span>
                <span className={cn('block text-xs font-semibold', b.chg >= 0 ? 'text-green' : 'text-red')}>{b.chg >= 0 ? '+' : ''}{b.chg.toFixed(1)}%</span>
              </span>
            </button>
          ))}
        </div>
      </MSection>

      <MSheet open={orders} onClose={() => setOrders(false)} title="My gift card orders">
        {giftOrders.length + purchases.length ? (
          <div className="max-h-[55vh] space-y-2 overflow-y-auto">
            {giftOrders.map((o) => (
              <button key={o.id} type="button" onClick={() => { setOrders(false); nav(`/giftcards/orders/${o.id}`) }} className="flex w-full items-center gap-3 rounded-[12px] border border-line p-3 text-left">
                <BrandMark id={o.brand} size={34} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">Sell {o.brand} · ${o.usd}</span><span className="block text-xs text-ink-3">{o.id} · {fmtDate(o.createdAt)}</span></span>
                <StatusBadge status={o.status === 'paid' ? 'completed' : 'processing'} className="px-2 py-[2px] text-[10.5px]" />
              </button>
            ))}
            {purchases.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-[12px] border border-line p-3">
                <BrandMark id={p.brand} size={34} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">Bought {p.brand} · ${p.usd} × {p.qty}</span><span className="block truncate font-mono text-[11px] text-ink-3">{p.codes[0]}{p.codes.length > 1 ? ` +${p.codes.length - 1}` : ''}</span></span>
                <Ticket className="size-4 text-gold" />
              </div>
            ))}
          </div>
        ) : <p className="py-6 text-center text-sm text-ink-3">No gift card orders yet.</p>}
      </MSheet>
    </div>
  )
}

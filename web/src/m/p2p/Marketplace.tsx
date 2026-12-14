import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Bell, SlidersHorizontal, ShieldCheck, ChevronDown, Check, ListChecks, Plus } from 'lucide-react'
import { useApp, useUnread } from '@/store/app'
import { useTitle } from '@/store/shell'
import { Avatar, Empty, Verified } from '@/components/ui'
import { MHeader, MIconBtn, MSheet, MSwitch } from '@/components/mobile'
import { offers as allOffers, sellerById } from '@/data/p2p'
import { cn, formatInputAmount, ngn, parseAmount } from '@/lib/utils'

const ASSETS = ['USDT', 'BTC', 'ETH', 'USDC'] as const
const METHODS = ['Any method', 'Bank transfer', 'Opay', 'Mobile money', 'Wise'] as const
const SORTS = ['Best rate', 'Fastest release', 'Highest completion'] as const
const short = (n: number) => (n >= 1_000_000 ? `₦${+(n / 1_000_000).toFixed(1)}m` : `₦${Math.round(n / 1000)}k`)

export default function MP2P() {
  const nav = useNavigate()
  const unread = useUnread()
  const myOffers = useApp((s) => s.myOffers)
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [asset, setAsset] = useState<(typeof ASSETS)[number]>('USDT')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<(typeof METHODS)[number]>('Any method')
  const [sort, setSort] = useState<(typeof SORTS)[number]>('Best rate')
  const [sheet, setSheet] = useState<null | 'amount' | 'method' | 'sort'>(null)
  const [jitter, setJitter] = useState(0)
  useTitle('P2P Market')

  useEffect(() => { const t = setInterval(() => setJitter((Math.random() - 0.5) * 1.2), 30_000); return () => clearInterval(t) }, [])

  const list = useMemo(() => {
    const amt = parseAmount(amount)
    const want = side === 'buy' ? 'sell' : 'buy'
    const l = allOffers.filter((o) => o.side === want && o.asset === asset && (method === 'Any method' || o.methods.includes(method)) && (!amt || (amt >= o.min && amt <= o.max)))
    return [...l].sort((a, b) => {
      if (sort === 'Best rate') return side === 'buy' ? a.rate - b.rate : b.rate - a.rate
      if (sort === 'Fastest release') return parseInt(sellerById(a.sellerId)!.release.slice(1)) - parseInt(sellerById(b.sellerId)!.release.slice(1))
      return sellerById(b.sellerId)!.completion - sellerById(a.sellerId)!.completion
    })
  }, [side, asset, amount, method, sort])
  const top = list.slice(0, 4)
  const tone = side === 'buy' ? 'bg-green text-on-gold' : 'bg-red text-white'

  return (
    <div>
      <MHeader title="P2P Market" right={<>
        <MIconBtn icon={Bell} label="Notifications" dot={unread > 0} onClick={() => nav('/notifications')} />
        <MIconBtn icon={SlidersHorizontal} label="Sort" onClick={() => setSheet('sort')} />
      </>} />

      <MSwitch tone={side === 'buy' ? 'green' : 'red'} value={side} onChange={setSide} options={[{ value: 'buy', label: 'Buy' }, { value: 'sell', label: 'Sell' }]} />
      <p className="mt-3 flex items-center gap-1.5 text-xs text-gold"><ShieldCheck className="size-3.5" />Escrow protected · reservations simulated in this prototype</p>

      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {ASSETS.map((a) => (
          <button key={a} type="button" onClick={() => setAsset(a)}
            className={cn('h-9 shrink-0 rounded-full border px-4 text-[13px] font-semibold transition-colors', asset === a ? 'border-gold/80 bg-gold/[0.1] text-gold' : 'border-line bg-surface text-ink-2')}>{a}</button>
        ))}
      </div>
      <div className="-mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {([
          ['amount', amount ? `₦${amount}` : 'Amount'],
          ['method', method === 'Any method' ? 'Any method' : method],
          ['sort', sort],
        ] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setSheet(k)} className="flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-ink-2">
            {l}<ChevronDown className="size-3.5 text-ink-3" />
          </button>
        ))}
      </div>

      {side === 'sell' && (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => nav('/p2p/offers/new')} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-gold text-[13px] font-semibold text-on-gold"><Plus className="size-4" />Create an offer</button>
          <button type="button" onClick={() => nav('/p2p/orders')} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-line-strong text-[13px] font-semibold"><ListChecks className="size-4" />My orders{myOffers.length > 0 && ` · ${myOffers.length}`}</button>
        </div>
      )}

      {top.length > 0 && (
        <>
          <div className="mt-5 mb-2.5 flex items-center justify-between text-[13px]"><span className="font-semibold text-ink-2">Top merchants today</span><span className="text-ink-3">{list.length} offers</span></div>
          <div className="grid grid-cols-4 gap-2">
            {top.map((o, i) => {
              const s = sellerById(o.sellerId)!
              return (
                <button key={o.id} type="button" onClick={() => nav(`/p2p/sellers/${s.id}`)} className="flex flex-col items-center gap-2 rounded-[14px] border border-line bg-surface py-3">
                  <Avatar name={s.name} size={32} />
                  <span className={cn('font-mono text-[11px] font-semibold', i === 0 ? 'text-gold' : 'text-ink')}>{(o.rate + jitter).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      <div className="mt-4 space-y-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((o, i) => {
            const s = sellerById(o.sellerId)!
            return (
              <m.article layout key={o.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.04 } }} exit={{ opacity: 0 }}
                className="rounded-[18px] border border-line bg-surface p-4">
                <button type="button" onClick={() => nav(`/p2p/sellers/${s.id}`)} className="flex w-full items-center gap-3 text-left">
                  <Avatar name={s.name} size={42} online />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="truncate">{s.name}</span>{s.verified && <Verified compact />}</span>
                    <span className="block truncate text-xs text-ink-3">{s.orders.toLocaleString()} trades · {s.completion}%</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display text-[19px] font-bold text-gold num">{ngn(o.rate + jitter)}</span>
                    <span className="text-[11px] text-ink-3">per {o.asset}</span>
                  </span>
                </button>
                <div className="my-3.5 h-px bg-line" />
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div><p className="text-ink-3">{side === 'buy' ? 'Available' : 'Wants'}</p><p className="mt-1 font-semibold text-ink num">{o.available.toLocaleString()} {o.asset}</p></div>
                  <div><p className="text-ink-3">Limits</p><p className="mt-1 font-semibold text-ink num">{short(o.min)} – {short(o.max)}</p></div>
                </div>
                <div className="mt-3.5 flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">{o.methods.map((mt) => <span key={mt} className="rounded-full bg-surface-3 px-2.5 py-1 text-[11px] text-ink-2">{mt}</span>)}</div>
                  <button type="button" onClick={() => nav(`/p2p/buy/${o.id}${amount ? `?amt=${parseAmount(amount)}` : ''}`)}
                    className={cn('h-10 shrink-0 rounded-[10px] px-6 font-display text-[15px] font-semibold active:scale-95 transition-transform', tone)}>{side === 'buy' ? 'Buy' : 'Sell'}</button>
                </div>
              </m.article>
            )
          })}
        </AnimatePresence>
        {list.length === 0 && <Empty title="No offers match" className="py-12">Try another amount or payment method.</Empty>}
      </div>

      <MSheet open={sheet === 'amount'} onClose={() => setSheet(null)} title="Amount in NGN">
        <input autoFocus inputMode="decimal" value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} placeholder="e.g. 500,000"
          className="h-14 w-full rounded-[14px] border border-line bg-surface-2 px-4 font-display text-xl font-bold outline-none focus:border-gold/70 num" />
        <div className="mt-3 flex gap-2">{[100_000, 500_000, 1_000_000].map((v) => <button key={v} type="button" onClick={() => setAmount(formatInputAmount(String(v)))} className="h-9 flex-1 rounded-full border border-line text-[13px]">{short(v)}</button>)}</div>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={() => { setAmount(''); setSheet(null) }} className="h-12 flex-1 rounded-[14px] border border-line-strong font-semibold">Clear</button>
          <button type="button" onClick={() => setSheet(null)} className="h-12 flex-1 rounded-[14px] bg-gold font-semibold text-on-gold">Apply</button>
        </div>
      </MSheet>
      <PickSheet open={sheet === 'method'} title="Payment method" options={METHODS} value={method} onPick={(v) => { setMethod(v); setSheet(null) }} onClose={() => setSheet(null)} />
      <PickSheet open={sheet === 'sort'} title="Sort offers by" options={SORTS} value={sort} onPick={(v) => { setSort(v); setSheet(null) }} onClose={() => setSheet(null)} />
    </div>
  )
}

function PickSheet<T extends string>({ open, title, options, value, onPick, onClose }: { open: boolean; title: string; options: readonly T[]; value: T; onPick: (v: T) => void; onClose: () => void }) {
  return (
    <MSheet open={open} onClose={onClose} title={title}>
      <div className="space-y-1">
        {options.map((o) => (
          <button key={o} type="button" onClick={() => onPick(o)} className={cn('flex h-12 w-full items-center justify-between rounded-[12px] px-3 text-left text-[15px]', o === value ? 'bg-gold/[0.08] font-semibold text-gold' : 'text-ink')}>
            {o}{o === value && <Check className="size-4" />}
          </button>
        ))}
      </div>
    </MSheet>
  )
}

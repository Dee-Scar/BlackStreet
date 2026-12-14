import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ChevronRight, Search, ShieldCheck, Star, TrendingDown, TrendingUp, X } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { MHeader, MIconBtn } from '@/components/mobile'
import { assets, NGN_PER_USD, useCrypto, useLivePrices } from '@/data/markets'
import { cn, ngn } from '@/lib/utils'
import { BarChart, CoinBadge, bars } from './shared'

type F = 'all' | 'gainers' | 'losers' | 'watch'
const FX_HISTORY = [1589, 1596, 1592, 1599, 1597, 1603, 1600, 1606, 1602, 1607, 1604, 1608.4]

export default function MCryptoMarkets() {
  useTitle('Markets')
  const nav = useNavigate()
  const { prices } = useLivePrices()
  const watch = useCrypto((s) => s.watch)
  const [f, setF] = useState<F>('all')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState(false)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return [...assets]
      .filter((a) => (f === 'gainers' ? a.change > 0 : f === 'losers' ? a.change < 0 : f === 'watch' ? watch.includes(a.sym) : true))
      .filter((a) => !t || a.sym.toLowerCase().includes(t) || a.name.toLowerCase().includes(t))
      .sort((a, b) => (f === 'gainers' ? b.change - a.change : f === 'losers' ? a.change - b.change : a.rank - b.rank))
  }, [f, q, watch])

  return (
    <div>
      <MHeader title="Markets" right={<MIconBtn icon={search ? X : Search} label={search ? 'Close search' : 'Search'} onClick={() => { setSearch((v) => !v); setQ('') }} />} />
      <AnimatePresence>
        {search && (
          <m.label initial={{ height: 0, opacity: 0 }} animate={{ height: 48, opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mb-3 flex items-center gap-3 overflow-hidden rounded-full border border-line bg-surface px-4">
            <Search className="size-4 text-ink-3" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search coins" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
          </m.label>
        )}
      </AnimatePresence>

      <button type="button" onClick={() => nav('/fx')} className="block w-full rounded-[18px] border border-line bg-surface p-4 text-left">
        <div className="flex items-start justify-between">
          <div><p className="text-xs text-ink-3">NGN / USD reference</p><p className="mt-1 font-display text-[24px] font-bold num">{ngn(1608.4)}</p></div>
          <span className="inline-flex items-center gap-1 rounded-full bg-green/15 px-2.5 py-1 text-xs font-semibold text-green"><TrendingUp className="size-3.5" />+0.6%</span>
        </div>
        <BarChart data={bars(FX_HISTORY, 14, 0.004)} height={44} className="mt-3 [&>span:last-child]:bg-green/30" />
      </button>

      <div className="mt-4 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {([['all', 'All'], ['gainers', 'Gainers'], ['losers', 'Losers'], ['watch', 'Watchlist']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setF(k)} className={cn('h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition-colors', f === k ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>{l}</button>
        ))}
      </div>

      <div className="mt-3 space-y-2.5">
        {list.map((a) => {
          const p = (prices[a.sym] ?? a.price) * NGN_PER_USD
          return (
            <m.button layout key={a.sym} type="button" onClick={() => nav(`/crypto/${a.sym.toLowerCase()}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-left active:bg-surface-2">
              <CoinBadge sym={a.sym} />
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-[15px] font-semibold">{a.name}{watch.includes(a.sym) && <Star className="size-3 text-gold" fill="currentColor" />}</span><span className="block text-xs text-ink-3">{a.sym} / NGN</span></span>
              <span className="text-right">
                <m.span key={Math.round(p)} initial={{ opacity: 0.5 }} animate={{ opacity: 1 }} className="block font-display text-[15px] font-bold num">{ngn(p, p > 1e4 ? 0 : 2)}</m.span>
                <span className={cn('flex items-center justify-end gap-0.5 font-mono text-xs', a.change > 0 ? 'text-green' : a.change < 0 ? 'text-red' : 'text-ink-3')}>{a.change > 0 ? '+' : ''}{a.change.toFixed(2)}%</span>
              </span>
            </m.button>
          )
        })}
        {list.length === 0 && <div className="flex flex-col items-center py-10 text-center"><TrendingDown className="size-8 text-ink-3" /><p className="mt-2 text-sm text-ink-3">{f === 'watch' ? 'Star a coin to add it to your watchlist.' : 'Nothing matches.'}</p></div>}
      </div>

      <button type="button" onClick={() => nav('/p2p')} className="mt-4 flex w-full items-center gap-3 rounded-[16px] border border-gold/25 bg-[linear-gradient(120deg,#d5ad621f,transparent_70%)] p-4 text-left">
        <span className="grid size-10 place-items-center rounded-[10px] bg-gold/15 text-gold"><ShieldCheck className="size-[18px]" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Buy crypto with naira</span><span className="block truncate text-xs text-ink-3">Escrow-protected P2P · 0% platform fee</span></span>
        <ChevronRight className="size-4 text-ink-3" />
      </button>
    </div>
  )
}

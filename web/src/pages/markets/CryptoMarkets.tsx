import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Search, ChevronDown, TrendingUp, TrendingDown, Star, ShieldAlert, SearchX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, Empty, Tabs } from '@/components/ui'
import { NumberTicker, Stagger, Item } from '@/components/fx'
import { assets, NGN_PER_USD, useCrypto, useLivePrices } from '@/data/markets'
import { cn } from '@/lib/utils'

type Tab = 'all' | 'holdings' | 'watch' | 'stable'
const usd = (n: number, dp = 2) => `$${n.toLocaleString(undefined, { minimumFractionDigits: dp, maximumFractionDigits: dp })}`
export const CoinIcon = ({ sym, color, size = 32 }: { sym: string; color: string; size?: number }) => (
  <span className="grid shrink-0 place-items-center rounded-full font-display font-bold text-white" style={{ width: size, height: size, background: color, fontSize: size * 0.42 }}>{sym[0]}</span>
)

export default function CryptoMarkets() {
  const { prices, at } = useLivePrices()
  const nav = useNavigate()
  const wallet = useApp((s) => s.wallet)
  const tier = useApp((s) => s.user.tier)
  const { holdings, watch, toggleWatch } = useCrypto()
  const [tab, setTab] = useState<Tab>('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'Market cap' | 'Price' | '24h change'>('Market cap')
  const secs = Math.max(1, Math.round((Date.now() - at) / 1000))
  useTitle('Crypto', `Live rates · updated ${secs}s ago`)

  const bal = (sym: string) => (sym === 'USDT' ? wallet.usdt : holdings[sym] ?? 0)
  const value = assets.reduce((a, x) => a + bal(x.sym) * prices[x.sym]!, 0)
  const change = assets.reduce((a, x) => a + bal(x.sym) * prices[x.sym]! * (x.change / 100), 0)
  const best = [...assets].sort((a, b) => b.change - a.change)[0]!

  const list = useMemo(() => {
    let l = assets.filter((a) => (tab === 'holdings' ? bal(a.sym) > 0 : tab === 'watch' ? watch.includes(a.sym) : tab === 'stable' ? a.stable : true))
    if (q) l = l.filter((a) => (a.sym + a.name).toLowerCase().includes(q.toLowerCase()))
    return [...l].sort((a, b) => (sort === 'Market cap' ? a.rank - b.rank : sort === 'Price' ? prices[b.sym]! - prices[a.sym]! : b.change - a.change))
  }, [tab, q, sort, watch, holdings, prices, wallet.usdt]) // eslint-disable-line

  return (
    <div>
      <h1 className="font-display text-[30px] font-bold">Crypto</h1>
      <p className="mt-1 mb-6 text-sm text-ink-2">Buy, sell and swap stablecoins and majors. Settled from your BlackStreet wallet.</p>
      {tier < 2 && (
        <div className="mb-5 flex items-center gap-4 rounded-[14px] border border-gold/70 bg-gold/[0.06] p-4">
          <ShieldAlert className="size-5 text-gold" /><p className="flex-1 text-sm text-ink-2"><b className="text-ink">Tier 2 verification required to trade.</b> You can browse live rates now — verify your identity to unlock buying and selling.</p>
          <Button size="sm" to="/verification">Verify now</Button>
        </div>
      )}
      <Stagger className="mb-6 grid grid-cols-4 overflow-hidden rounded-[16px] border border-line bg-surface">
        {[
          ['Portfolio value', <NumberTicker value={value} format={(n) => usd(n)} />, `₦${Math.round(value * NGN_PER_USD).toLocaleString()}`, ''],
          ['24-hour change', <span className="flex items-center gap-2">{change >= 0 ? '+' : '−'}{usd(Math.abs(change))}{change >= 0 ? <TrendingUp className="size-5" /> : <TrendingDown className="size-5" />}</span>, `${((change / value) * 100).toFixed(2)}%`, change >= 0 ? 'text-green' : 'text-red'],
          ['Best performer', best.sym, `+${best.change}%`, 'text-green'],
          ['In open escrow', `${wallet.usdtReserved.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`, 'P2P orders', 'text-gold'],
        ].map(([l, v, s, c], i) => (
          <Item key={i} className={cn('px-5 py-5', i < 3 && 'border-r border-line')}><p className="text-[13px] text-ink-3">{l as string}</p><p className={cn('mt-1 font-display text-[24px] font-bold', c as string)}>{v}</p><p className="text-xs text-ink-3">{s as string}</p></Item>
        ))}
      </Stagger>

      <section className="card overflow-hidden">
        <div className="flex items-center gap-4 border-b border-line px-5 pt-4">
          <Tabs id="cryptotabs" className="flex-1 border-0" value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All assets' }, { value: 'holdings', label: 'My holdings' }, { value: 'watch', label: 'Watchlist' }, { value: 'stable', label: 'Stablecoins' }]} />
          <div className="mb-3 flex h-10 w-56 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 focus-within:border-gold"><Search className="size-4 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search assets" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" /></div>
          <button onClick={() => setSort((s) => (s === 'Market cap' ? 'Price' : s === 'Price' ? '24h change' : 'Market cap'))} className="mb-3 flex h-10 items-center gap-2 rounded-[10px] border border-line px-3.5 text-[13px] text-ink-2 hover:text-ink">{sort}<ChevronDown className="size-3.5" /></button>
        </div>
        <div className="grid grid-cols-[36px_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)_110px] gap-4 border-b border-line bg-surface-2/50 px-5 py-2.5 text-[11px] text-ink-3">
          <span /><span>Asset</span><span className="text-right">Price</span><span className="text-right">24h</span><span className="text-right">Market cap</span><span className="text-right">Your balance</span><span />
        </div>
        {list.length === 0 ? <Empty icon={SearchX} title={tab === 'watch' ? 'Your watchlist is empty' : 'No assets found'}>{tab === 'watch' ? 'Star an asset to follow it here.' : 'Try another search.'}</Empty> : (
          <AnimatePresence initial={false}>
            {list.map((a) => {
              const b = bal(a.sym)
              const p = prices[a.sym]!
              return (
                <m.div layout key={a.sym} onClick={() => nav(`/crypto/${a.sym.toLowerCase()}`)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="grid cursor-pointer grid-cols-[36px_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.2fr)_110px] items-center gap-4 border-b border-line px-5 py-3.5 transition-colors last:border-0 hover:bg-surface-2">
                  <button onClick={(e) => { e.stopPropagation(); toggleWatch(a.sym) }} aria-label="Watch"><Star className={cn('size-4 transition-colors', watch.includes(a.sym) ? 'fill-gold text-gold' : 'text-ink-3 hover:text-ink')} /></button>
                  <div className="flex items-center gap-3"><CoinIcon sym={a.sym} color={a.color} /><div><p className="font-display font-semibold">{a.sym}</p><p className="text-xs text-ink-3">{a.name}</p></div></div>
                  <m.p key={p} initial={{ color: '#d5ad62' }} animate={{ color: '#ffffff' }} transition={{ duration: 1 }} className="text-right font-mono text-sm">{usd(p, p < 10 ? 2 : 2)}</m.p>
                  <p className={cn('text-right font-mono text-sm', a.change > 0 ? 'text-green' : a.change < 0 ? 'text-red' : 'text-ink-3')}>{a.change > 0 ? '+' : ''}{a.change.toFixed(2)}%</p>
                  <p className="text-right font-mono text-sm text-ink-2">{a.cap}</p>
                  <div className="text-right"><p className={cn('font-mono text-sm', !b && 'text-ink-3')}>{b.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: a.stable ? 2 : 5 })} {a.sym}</p><p className="font-mono text-[11px] text-ink-3">{b ? usd(b * p) : '—'}</p></div>
                  <div className="flex justify-end"><Button variant="outline" onClick={(e) => { e.stopPropagation(); nav(`/crypto/${a.sym.toLowerCase()}`) }}>Trade</Button></div>
                </m.div>
              )
            })}
          </AnimatePresence>
        )}
      </section>
    </div>
  )
}

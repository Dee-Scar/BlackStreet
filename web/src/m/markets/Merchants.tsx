import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { Check, Search, SearchX, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Avatar, Verified } from '@/components/ui'
import { MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { deskRate, fxMerchants, type FxMerchant } from '@/data/markets'
import { cn, ngn } from '@/lib/utils'

export type Sort = 'rate' | 'speed' | 'trades'
export const SORTS: [Sort, string][] = [['rate', 'Best rate'], ['speed', 'Fastest release'], ['trades', 'Most trades']]
export const STATUS: Record<FxMerchant['status'], [string, string]> = { online: ['Online', 'text-green'], busy: ['Busy', 'text-amber'], offline: ['Offline', 'text-ink-3'] }

/** Filters shared by M45.1 and 16.4. */
export function useMerchantList() {
  const [q, setQ] = useState('')
  const [verified, setVerified] = useState(false)
  const [online, setOnline] = useState(false)
  const [usdNgn, setUsdNgn] = useState(false)
  const [sort, setSort] = useState<Sort>('rate')
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    let l = fxMerchants.map((x) => ({ ...x, rate: deskRate(x, 'USD', 'NGN') }))
    if (t) l = l.filter((x) => x.name.toLowerCase().includes(t) || x.pairs.some((p) => p.toLowerCase().includes(t)))
    if (verified) l = l.filter((x) => x.verified)
    if (online) l = l.filter((x) => x.status === 'online')
    if (usdNgn) l = l.filter((x) => x.pairs.includes('USD'))
    return l.sort((a, b) => (sort === 'rate' ? b.rate - a.rate : sort === 'speed' ? a.eta - b.eta : b.trades - a.trades))
  }, [q, verified, online, usdNgn, sort])
  const clear = () => { setQ(''); setVerified(false); setOnline(false); setUsdNgn(false) }
  return { q, setQ, verified, setVerified, online, setOnline, usdNgn, setUsdNgn, sort, setSort, list, clear }
}
export const tradeLink = (id: string) => `/fx/trade/${id}?from=USD&to=NGN&amt=5000`

/** M45.1 — Merchants · Directory */
export default function MMerchants() {
  const nav = useNavigate()
  const f = useMerchantList()
  const [sheet, setSheet] = useState(false)
  useTitle('Merchants')
  const all = !f.verified && !f.online && !f.usdNgn
  const chips: [string, boolean, () => void][] = [
    ['All', all, f.clear],
    ['USD → NGN', f.usdNgn, () => f.setUsdNgn(!f.usdNgn)],
    ['Verified', f.verified, () => f.setVerified(!f.verified)],
    ['Online', f.online, () => f.setOnline(!f.online)],
  ]

  return (
    <div>
      <MHeader title="Merchants" right={<MIconBtn icon={SlidersHorizontal} label="Sort merchants" dot={f.sort !== 'rate'} onClick={() => setSheet(true)} />} />
      <label className="flex h-12 items-center gap-3 rounded-full border border-line-strong bg-surface px-4 focus-within:border-gold/60">
        <Search className="size-[18px] text-ink-3" />
        <input value={f.q} onChange={(e) => f.setQ(e.target.value)} placeholder="Search merchants or currencies" aria-label="Search merchants" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>
      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-gold"><ShieldCheck className="size-3.5" />All merchant trades are escrow protected · simulated</p>
      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {chips.map(([l, on, fn]) => (
          <button key={l} type="button" onClick={fn} className={cn('h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium', on ? 'border-gold bg-gold text-on-gold' : 'border-line-strong bg-surface text-ink-2')}>{l}</button>
        ))}
      </div>

      <div className="mt-3 space-y-2.5">
        {f.list.map((x, i) => {
          const [st, tone] = STATUS[x.status]
          return (
            <m.div key={x.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="rounded-[16px] border border-line bg-surface p-3.5">
              <div className="flex items-center gap-3 border-b border-line pb-3">
                <Avatar name={x.name} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="truncate">{x.name}</span>{x.verified && <Verified compact />}</p>
                  <p className="text-xs text-ink-3">{x.trades.toLocaleString()} trades · {x.completion}%</p>
                </div>
                <span className={cn('flex shrink-0 items-center gap-1.5 text-xs font-semibold', tone)}><span className="size-1.5 rounded-full bg-current" />{st}</span>
              </div>
              <div className="flex items-center gap-3 pt-3">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[17px] font-bold text-gold num">{ngn(x.rate)} / $1</p>
                  <p className="truncate text-xs text-ink-3">{x.pairs.join(' · ')} · ~{x.eta} min release</p>
                </div>
                <button type="button" disabled={x.status === 'offline'} onClick={() => nav(tradeLink(x.id))} className="flex h-10 items-center gap-1.5 rounded-[10px] bg-gold px-4 text-[14px] font-semibold text-on-gold active:scale-95 disabled:opacity-40"><ShieldCheck className="size-4" />Trade</button>
              </div>
            </m.div>
          )
        })}
        {!f.list.length && (
          <div className="flex flex-col items-center py-12 text-center">
            <SearchX className="size-9 text-ink-3" />
            <p className="mt-3 font-display text-[17px] font-semibold">No merchants match</p>
            <button type="button" onClick={f.clear} className="mt-2 text-sm font-semibold text-gold">Clear filters</button>
          </div>
        )}
      </div>

      <MSheet open={sheet} onClose={() => setSheet(false)} title="Sort merchants">
        <div className="space-y-2">
          {SORTS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => { f.setSort(k); setSheet(false) }} className={cn('flex w-full items-center justify-between rounded-[12px] border px-4 py-3.5 text-left text-[15px] font-medium', f.sort === k ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}>{l}{f.sort === k && <Check className="size-4 text-gold" />}</button>
          ))}
        </div>
      </MSheet>
    </div>
  )
}

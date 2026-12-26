import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowDownUp, Check, FileQuestion, Radio, Search, ShieldCheck } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Avatar, Button, Empty, Verified } from '@/components/ui'
import { cn, ngn } from '@/lib/utils'
import { SORTS, STATUS, tradeLink, useMerchantList } from '@/m/markets/Merchants'

function FilterBtn({ on, onClick, children, icon: Icon }: { on: boolean; onClick: () => void; children: React.ReactNode; icon?: typeof Check }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={cn('flex h-10 items-center gap-2 rounded-full border px-4 text-[13px] font-semibold transition-colors', on ? 'border-gold/60 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2 hover:border-ink-3')}>
      {Icon && <Icon className="size-3.5" />}{children}{on && <Check className="size-3.5" />}
    </button>
  )
}

/** 16.4 — Merchants · Directory */
export default function Merchants() {
  const nav = useNavigate()
  const f = useMerchantList()
  useTitle('Merchants', 'Verified FX and P2P merchants · all trades escrow protected')
  const next = SORTS[(SORTS.findIndex(([k]) => k === f.sort) + 1) % SORTS.length]

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <label className="flex h-12 w-[300px] items-center gap-3 rounded-full border border-line-strong bg-surface px-4 focus-within:border-gold/60">
          <Search className="size-4 text-ink-3" />
          <input value={f.q} onChange={(e) => f.setQ(e.target.value)} placeholder="Search merchants or currencies" aria-label="Search merchants" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
        </label>
        <FilterBtn on={f.usdNgn} onClick={() => f.setUsdNgn(!f.usdNgn)}>USD → NGN</FilterBtn>
        <FilterBtn on={f.verified} onClick={() => f.setVerified(!f.verified)}>Verified only</FilterBtn>
        <FilterBtn on={f.online} onClick={() => f.setOnline(!f.online)} icon={Radio}>Online now</FilterBtn>
        <button type="button" onClick={() => f.setSort(next[0])} className="flex h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink-2 hover:border-ink-3" title={`Sort by ${next[1].toLowerCase()}`}>
          <ArrowDownUp className="size-3.5" />{SORTS.find(([k]) => k === f.sort)![1]}
        </button>
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-gold/10 px-3.5 py-2 text-xs font-semibold text-gold"><ShieldCheck className="size-3.5" />Escrow protected</span>
      </div>

      <section className="card overflow-hidden">
        <div className="grid grid-cols-[minmax(0,2.2fr)_1.3fr_1fr_0.9fr_0.8fr_0.9fr_96px] items-center gap-4 border-b border-line px-5 py-3.5 text-[11px] font-semibold tracking-[0.12em] text-ink-3">
          <span>MERCHANT</span><span>PAIRS</span><span>RATE</span><span>COMPLETION</span><span>RELEASE</span><span>STATUS</span><span />
        </div>
        {f.list.length === 0 ? <Empty icon={FileQuestion} title="No merchants match these filters" action={<Button variant="outline" size="sm" onClick={f.clear}>Clear filters</Button>} /> : f.list.map((x, i) => {
          const [st, tone] = STATUS[x.status]
          return (
            <m.div key={x.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: i * 0.03 } }}
              className="grid grid-cols-[minmax(0,2.2fr)_1.3fr_1fr_0.9fr_0.8fr_0.9fr_96px] items-center gap-4 border-b border-line px-5 py-3.5 text-sm last:border-0 hover:bg-surface-2/60">
              <button type="button" onClick={() => nav(`/messages?t=${x.id}`)} className="flex min-w-0 items-center gap-3 text-left">
                <Avatar name={x.name} size={36} />
                <span className="min-w-0"><span className="flex items-center gap-1.5 font-semibold"><span className="truncate">{x.name}</span>{x.verified && <Verified compact />}</span><span className="block text-xs text-ink-3">{x.trades.toLocaleString()} trades</span></span>
              </button>
              <span className="text-ink-2">{x.pairs.join(' · ')}</span>
              <span className="font-display font-bold text-gold num">{ngn(x.rate)}</span>
              <span className="text-ink-2">{x.completion}%</span>
              <span className="text-ink-2">~{x.eta} min</span>
              <span className={cn('flex items-center gap-1.5 text-xs font-semibold', tone)}><span className="size-1.5 rounded-full bg-current" />{st}</span>
              <Button size="sm" disabled={x.status === 'offline'} onClick={() => nav(tradeLink(x.id))}>Trade</Button>
            </m.div>
          )
        })}
      </section>
      <p className="mt-3 text-xs text-ink-3">Rates are each merchant's firm USD → NGN quote. You lock one for 10 minutes on the next screen; offline merchants can't take new orders.</p>
    </div>
  )
}

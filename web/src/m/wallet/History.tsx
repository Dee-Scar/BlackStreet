import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useApp, type Txn } from '@/store/app'
import { useTitle } from '@/store/shell'
import { statusMeta } from '@/components/ui'
import { MHeader, MIconBtn, MRow } from '@/components/mobile'
import { Empty } from '@/components/ui'
import { txVisual } from '@/pages/wallet/shared'
import { cn, fmtTime, ngn } from '@/lib/utils'

const FILTERS = [
  { id: 'all', l: 'All', f: () => true },
  { id: 'dep', l: 'Deposits', f: (t: Txn) => t.kind === 'deposit' },
  { id: 'esc', l: 'Escrow', f: (t: Txn) => t.kind === 'escrow' || t.kind === 'p2p' || t.kind === 'release' || t.kind === 'refund' },
  { id: 'pay', l: 'Payouts', f: (t: Txn) => t.kind === 'withdrawal' || t.kind === 'release' },
  { id: 'trf', l: 'Transfers', f: (t: Txn) => t.kind === 'transfer' },
] as const

const day = (t: number) => { const d = new Date(t), n = new Date(); const y = new Date(n); y.setDate(n.getDate() - 1); return d.toDateString() === n.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : 'Earlier' }
const stTone = (tone: string) => (tone === 'green' ? 'text-green' : tone === 'amber' ? 'text-amber' : tone === 'red' ? 'text-red' : tone === 'gold' ? 'text-gold' : 'text-ink-3')

export default function MHistory() {
  const nav = useNavigate()
  const txns = useApp((s) => s.txns)
  const hide = useApp((s) => s.hideBalances)
  const [f, setF] = useState<(typeof FILTERS)[number]['id']>('all')
  const [q, setQ] = useState('')
  useTitle('History')

  const groups = useMemo(() => {
    const fil = FILTERS.find((x) => x.id === f)!.f
    const t = q.trim().toLowerCase()
    const g: Record<string, Txn[]> = {}
    ;[...txns].sort((a, b) => b.at - a.at).filter((x) => fil(x) && (!t || (x.title + x.sub + x.id).toLowerCase().includes(t))).forEach((x) => { (g[day(x.at)] ??= []).push(x) })
    return Object.entries(g)
  }, [txns, f, q])

  return (
    <div>
      <MHeader title="History" back="/wallet" right={<MIconBtn icon={SlidersHorizontal} label="Filters" className="border-0 bg-transparent" onClick={() => setF('all')} />} />
      <label className="flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-3">
        <Search className="size-[18px] text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search transactions, references" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>
      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {FILTERS.map((x) => (
          <button key={x.id} type="button" onClick={() => setF(x.id)}
            className={cn('h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold transition-colors', f === x.id ? 'border-gold bg-gold text-on-gold' : 'border-line bg-surface text-ink-2')}>{x.l}</button>
        ))}
      </div>

      {groups.length === 0 ? <Empty title="No transactions" className="py-16">Try a different filter or search.</Empty> : groups.map(([g, list]) => (
        <section key={g} className="mt-4">
          <p className="mb-2 text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{g}</p>
          <div className="space-y-2.5">
            {list.map((t) => {
              const v = txVisual(t); const st = statusMeta[t.status]
              return (
                <MRow key={t.id} icon={v.icon} title={t.title} sub={fmtTime(t.at)} onClick={() => nav(`/wallet/history/${t.id}`)}
                  right={<>
                    <span className={cn('block font-display text-[15px] font-bold num', t.amount > 0 ? 'text-green' : 'text-ink')}>{hide ? '₦ ••••' : `${t.amount > 0 ? '+' : '−'}${ngn(Math.abs(t.amount), 0)}`}</span>
                    <span className={cn('text-[11px] font-semibold', stTone(st.tone))}>{st.label}</span>
                  </>} />
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { RotateCcw, Download, ListFilter, CircleDot, CalendarDays, Coins, ChevronRight, ChevronLeft, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp, type TxStatus, type Txn } from '@/store/app'
import { Button, Empty, IconBox, Select, StatusBadge, Tabs, statusMeta } from '@/components/ui'
import { Money, txVisual, amountTone } from './shared'
import { cn, downloadText, fmtDate, fmtTime } from '@/lib/utils'

const TABS = ['All activity', 'P2P escrow', 'Deposits', 'Withdrawals', 'Transfers'] as const
const tabKinds: Record<(typeof TABS)[number], Txn['kind'][] | null> = {
  'All activity': null, 'P2P escrow': ['escrow', 'p2p', 'release', 'refund', 'cancel'], Deposits: ['deposit'], Withdrawals: ['withdrawal'], Transfers: ['transfer'],
}
const PER = 8

/** Pads real transactions with older simulated history so pagination is meaningful */
export function useHistory() {
  const txns = useApp((s) => s.txns)
  return useMemo(() => {
    const extra: Txn[] = []
    const kinds: Txn['kind'][] = ['deposit', 'p2p', 'withdrawal', 'transfer', 'release', 'p2p']
    const base = Date.now() - 6 * 86400_000
    for (let i = 0; i < 129; i++) {
      const k = kinds[i % kinds.length]!
      const amt = ((i * 7919) % 900 + 50) * 1000
      extra.push({
        id: `BS-${k === 'deposit' ? 'DEP' : k === 'withdrawal' ? 'WDR' : k === 'transfer' ? 'TRF' : 'P2P'}-${80000 - i * 37}`,
        kind: k, title: { deposit: 'Deposit · bank transfer', p2p: 'P2P order · buy', withdrawal: 'Withdrawal to bank', transfer: 'Internal transfer', release: 'P2P escrow release' }[k as 'deposit'] ?? 'Activity',
        sub: k === 'p2p' ? 'Buy USDT from Yemi FX' : k === 'deposit' ? 'GTBank ••••4471' : k === 'withdrawal' ? 'Access Bank ••••9013' : k === 'transfer' ? 'To Nkem Eze (@nkem.e)' : 'Released to Tari Digital',
        amount: k === 'deposit' ? amt : -amt, meta: k === 'p2p' || k === 'release' ? `${(amt / 1610).toFixed(2)} USDT` : 'Simulated', status: 'completed', at: base - i * 9 * 3600_000,
      })
    }
    return [...txns, ...extra]
  }, [txns])
}

export default function History() {
  const all = useHistory()
  useTitle('Transaction history', `${all.length} simulated transactions`)
  const nav = useNavigate()
  const [tab, setTab] = useState<(typeof TABS)[number]>('All activity')
  const [type, setType] = useState('All types')
  const [status, setStatus] = useState<'all' | TxStatus>('all')
  const [range, setRange] = useState('All time')
  const [cur, setCur] = useState('All currencies')
  const [page, setPage] = useState(1)

  const rows = useMemo(() => {
    const kinds = tabKinds[tab]
    const now = Date.now()
    const maxAge = range === 'Last 24 hours' ? 86400_000 : range === 'Last 7 days' ? 7 * 86400_000 : range === 'Last 30 days' ? 30 * 86400_000 : Infinity
    return all.filter((t) =>
      (!kinds || kinds.includes(t.kind)) &&
      (type === 'All types' || (type === 'Money in' ? t.amount > 0 : t.amount < 0)) &&
      (status === 'all' || t.status === status) &&
      now - t.at <= maxAge &&
      (cur === 'All currencies' || (cur === 'USDT' ? t.meta?.includes('USDT') : !t.meta?.includes('USDT'))))
  }, [all, tab, type, status, range, cur])
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const view = rows.slice((page - 1) * PER, page * PER)
  const reset = () => { setTab('All activity'); setType('All types'); setStatus('all'); setRange('All time'); setCur('All currencies'); setPage(1) }

  const exportCsv = () => {
    const head = 'Date,Time,Reference,Transaction,Detail,Amount (NGN),Meta,Status\n'
    const body = rows.map((t) => [fmtDate(t.at), fmtTime(t.at), t.id, t.title, t.sub, t.amount, t.meta ?? '', statusMeta[t.status].label].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    downloadText('blackstreet-transactions.csv', head + body, 'text/csv')
    toast.success('CSV exported', { description: `${rows.length} transactions` })
  }
  const pageList = pages <= 7 ? Array.from({ length: pages }, (_, i) => i + 1)
    : page <= 3 ? [1, 2, 3, 4, -1, pages]
      : page >= pages - 2 ? [1, -1, pages - 3, pages - 2, pages - 1, pages]
        : [1, -1, page - 1, page, page + 1, -1, pages]

  return (
    <div>
      <div className="mb-5 flex items-end justify-between">
        <Tabs id="hist" tabs={TABS} value={tab} onChange={(v) => { setTab(v); setPage(1) }} className="flex-1 border-b-0" />
        <div className="flex gap-2">
          <Button variant="ghost" icon={RotateCcw} onClick={reset}>Reset</Button>
          <Button variant="outline" icon={Download} onClick={exportCsv}>Export CSV</Button>
        </div>
      </div>
      <div className="card mb-5 grid grid-cols-4 gap-3.5 p-4">
        <Select label="Transaction type" icon={ListFilter} value={type} onChange={(v) => { setType(v); setPage(1) }} options={['All types', 'Money in', 'Money out']} />
        <Select label="Status" icon={CircleDot} value={status} onChange={(v) => { setStatus(v); setPage(1) }} options={[{ value: 'all', label: 'All statuses' }, ...Object.entries(statusMeta).map(([k, v]) => ({ value: k as TxStatus, label: v.label }))]} />
        <Select label="Date range" icon={CalendarDays} value={range} onChange={(v) => { setRange(v); setPage(1) }} options={['All time', 'Last 24 hours', 'Last 7 days', 'Last 30 days']} />
        <Select label="Currency" icon={Coins} value={cur} onChange={(v) => { setCur(v); setPage(1) }} options={['All currencies', 'NGN', 'USDT']} />
      </div>
      <div className="card overflow-hidden">
        <div className="grid grid-cols-[130px_minmax(0,1fr)_160px_170px_240px_24px] gap-4 border-b border-line px-5 py-3 text-[11px] font-semibold tracking-[0.12em] text-ink-3">
          <span>DATE</span><span>TRANSACTION</span><span>REFERENCE</span><span>AMOUNT</span><span>STATUS</span><span />
        </div>
        <AnimatePresence mode="popLayout" initial={false}>
          {view.length === 0 && <Empty icon={SearchX} title="No transactions match these filters" action={<Button onClick={reset}>Clear filters</Button>}>Try widening the date range or status.</Empty>}
          {view.map((t, i) => {
            const v = txVisual(t)
            return (
              <m.button layout key={t.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.025 } }} exit={{ opacity: 0 }} onClick={() => nav(`/wallet/history/${t.id}`)}
                className="group grid w-full grid-cols-[130px_minmax(0,1fr)_160px_170px_240px_24px] items-center gap-4 border-b border-line px-5 py-3.5 text-left transition-colors last:border-0 hover:bg-surface-2">
                <span><span className="block text-sm">{fmtDate(t.at)}</span><span className="font-mono text-[11px] text-ink-3">{fmtTime(t.at)}</span></span>
                <span className="flex min-w-0 items-center gap-3"><IconBox icon={v.icon} tone={v.tone} size={32} /><span className="min-w-0"><span className="block truncate text-sm font-medium">{t.title}</span><span className="block truncate text-xs text-ink-3">{t.sub}</span></span></span>
                <span className="truncate font-mono text-xs text-ink-2">{t.id}</span>
                <span><Money value={t.amount} signed className={cn('block font-display text-sm font-semibold', amountTone(t.amount))} /><span className="text-[11px] text-ink-3">{t.meta}</span></span>
                <span><StatusBadge status={t.status} /></span>
                <ChevronRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" />
              </m.button>
            )
          })}
        </AnimatePresence>
      </div>
      <div className="mt-4 flex items-center justify-between">
        <p className="text-[13px] text-ink-3">Showing {rows.length ? (page - 1) * PER + 1 : 0}–{Math.min(page * PER, rows.length)} of {rows.length} simulated transactions</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" icon={ChevronLeft} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          {pageList.map((p, i) => p === -1 ? <span key={i} className="grid h-9 w-9 place-items-center rounded-[9px] bg-surface-2 text-ink-3">…</span> : (
            <button key={p} onClick={() => setPage(p)} className={cn('h-9 w-9 rounded-[9px] text-sm font-semibold transition-colors', page === p ? 'bg-gold text-on-gold' : 'bg-surface-2 text-ink-2 hover:text-ink')}>{p}</button>
          ))}
          <Button variant="outline" size="sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>
    </div>
  )
}

import { useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { Share2, Copy, Download, Flag, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { Empty, statusMeta } from '@/components/ui'
import { MHeader, MIconBtn } from '@/components/mobile'
import { txVisual } from '@/pages/wallet/shared'
import { cn, copy, downloadText, fmtDate, fmtTime, fmtTimeSec, ngn } from '@/lib/utils'

const tile: Record<string, string> = { green: 'bg-green-soft text-green', amber: 'bg-amber-soft text-amber', gold: 'bg-gold-soft text-gold', blue: 'bg-blue-soft text-blue', red: 'bg-red-soft text-red', neutral: 'bg-surface-3 text-ink-2', verified: 'bg-gold-soft text-gold' }
const pill: Record<string, string> = { green: 'bg-green-soft text-green', amber: 'bg-amber-soft text-amber', gold: 'bg-gold-soft text-gold', blue: 'bg-blue-soft text-blue', red: 'bg-red-soft text-red', neutral: 'bg-surface-3 text-ink-2', verified: 'bg-gold-soft text-gold' }

export default function MTxDetails() {
  const { id } = useParams()
  const nav = useNavigate()
  const t = useApp((s) => s.txns.find((x) => x.id === id))
  const balance = useApp((s) => s.wallet.available)
  useTitle('Transaction')
  if (!t) return <><MHeader title="Transaction" back="/wallet/history" /><Empty title="Transaction not found" /></>

  const v = txVisual(t)
  const st = statusMeta[t.status]
  const SI = st.icon
  const done = t.status === 'completed'
  const steps = t.kind === 'deposit'
    ? ['Initiated', 'Funds received', 'Credited to wallet']
    : t.kind === 'withdrawal' ? ['Initiated', 'Sent to bank', 'Arrived at bank'] : t.kind === 'transfer' ? ['Initiated', 'Authorised', 'Delivered'] : ['Created', 'Processed', 'Settled']
  const reached = done ? 3 : t.status === 'processing' ? 2 : 1
  const fee = t.kind === 'withdrawal' ? 52.5 : 0
  const rows: [string, React.ReactNode][] = [
    ['Type', t.title],
    [t.amount >= 0 ? 'From' : 'To', t.sub],
    ['Reference', <button key="r" type="button" onClick={() => { copy(t.id); toast.success('Reference copied') }} className="inline-flex items-center gap-1.5 font-mono">{t.id}<Copy className="size-3.5 text-gold" /></button>],
    ['Fee', <span key="f" className={fee ? '' : 'text-green'}>{ngn(fee)}</span>],
    ...(t.meta ? [['Details', t.meta] as [string, React.ReactNode]] : []),
    ['Balance after', ngn(balance)],
  ]

  return (
    <div>
      <MHeader title="Transaction" back="/wallet/history" right={<MIconBtn icon={Share2} label="Share" className="border-0 bg-transparent" onClick={() => { copy(`${t.title} · ${ngn(t.amount)} · ${t.id}`); toast.success('Receipt summary copied') }} />} />
      <div className="text-center">
        <m.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          className={cn('mx-auto grid size-16 place-items-center rounded-full', tile[v.tone])}><v.icon className="size-7" /></m.span>
        <p className={cn('mt-4 font-display text-[32px] font-bold tracking-[-0.02em] num', t.amount > 0 && 'text-ink')}>{t.amount > 0 ? '+' : '−'}{ngn(Math.abs(t.amount))}</p>
        <span className={cn('mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold', pill[st.tone])}><SI className="size-3.5" />{st.label}</span>
        <p className="mt-2 text-[13px] text-ink-3">{fmtTime(t.at)} · {fmtDate(t.at)}</p>
      </div>

      <div className="mt-5 rounded-[16px] border border-line bg-surface px-4">
        {rows.map(([l, val]) => <div key={l} className="flex items-center justify-between gap-4 border-b border-line py-3 text-[13px] last:border-0"><span className="shrink-0 text-ink-3">{l}</span><span className="min-w-0 truncate text-right font-medium">{val}</span></div>)}
      </div>

      <div className="mt-3 rounded-[16px] border border-line bg-surface px-4">
        {steps.map((s, i) => {
          const ok = i < reached
          const now = i === reached && !done
          return (
            <div key={s} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
              <span className={cn('grid size-6 place-items-center rounded-full', ok ? 'bg-green-soft text-green' : now ? 'bg-amber-soft text-amber' : 'bg-surface-3 text-ink-3')}>
                {ok ? <Check className="size-3.5" strokeWidth={3} /> : now ? <Loader2 className="size-3.5 animate-spin" /> : null}
              </span>
              <span className={cn('flex-1 text-sm', ok ? 'font-medium' : 'text-ink-3')}>{s}</span>
              <span className="font-mono text-xs text-ink-3">{ok ? fmtTimeSec(t.at + i * 2000) : '—'}</span>
            </div>
          )
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => { downloadText(`receipt-${t.id}.txt`, `BlackStreet receipt\n${t.title}\nAmount: ${ngn(t.amount)}\nReference: ${t.id}\nStatus: ${st.label}\nDate: ${fmtDate(t.at)} ${fmtTime(t.at)}\n(Simulated prototype funds)`); toast.success('Receipt downloaded') }}
          className="flex h-[50px] items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-surface font-semibold"><Download className="size-4" />Download receipt</button>
        <button type="button" onClick={() => nav('/messages?t=support')} className="flex h-[50px] items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-surface-2 font-semibold"><Flag className="size-4" />Report issue</button>
      </div>
    </div>
  )
}

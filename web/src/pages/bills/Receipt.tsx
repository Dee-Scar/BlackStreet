import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowDown, Bookmark, Check, CircleCheck, Copy, Download, LifeBuoy, MessageSquareText, Plus, Printer, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices, CAT_LABEL } from '@/store/services'
import { BackLink, Badge, Button, Row } from '@/components/ui'
import { copy, downloadText, fmtDate, fmtTime, ngn } from '@/lib/utils'
import { LIVE } from '@/lib/env'

/** 14.3 — Bills · Receipt & token, desktop */
export default function BillReceiptDesktop() {
  const { id } = useParams()
  const nav = useNavigate()
  const r = useServices((s) => s.receipts.find((x) => x.id === id))
  const save = useServices((s) => s.saveBeneficiary)
  const saved = useServices((s) => !!r && s.beneficiaries.some((b) => b.account === r.account && b.provider === r.provider))
  const available = useApp((s) => s.wallet.available)
  useTitle('Payment receipt', r ? `${r.provider} · ${r.id}` : undefined)
  if (!r) return <Navigate to="/bills" replace />

  const total = r.amount + r.fee
  const title = r.cat === 'electricity' ? (r.token ? 'Electricity purchased' : 'Electricity bill paid') : r.cat === 'airtime' ? 'Airtime sent' : r.cat === 'data' ? 'Data bundle sent' : r.cat === 'cable' ? 'Subscription renewed' : `${CAT_LABEL[r.cat]} bill paid`
  const sub = r.cat === 'electricity' ? `${ngn(r.amount, 0)} of ${r.token ? 'prepaid units added to' : 'credit paid on'} meter ${r.account} · ${fmtDate(r.at)}, ${fmtTime(r.at)}`
    : `${ngn(r.amount, 0)} to ${r.provider} · ${r.account} · ${fmtDate(r.at)}, ${fmtTime(r.at)}`
  const lines = [`BLACKSTREET — PAYMENT RECEIPT (SIMULATED)`, '', title, `Biller: ${r.provider}${r.plan ? ' · ' + r.plan : ''}`, `Account: ${r.account}`, ...(r.holder ? [`Name: ${r.holder}`] : []), ...(r.token ? [`Token: ${r.token}`] : []), ...(r.units ? [`Units: ${r.units}`] : []), `Amount: ${ngn(r.amount)}`, `Fee: ${ngn(r.fee)}`, `Total debited: ${ngn(total)}`, `Reference: ${r.id}`, `Date: ${fmtDate(r.at)} ${fmtTime(r.at)}`]
  const share = async () => { const text = lines.slice(2).join('\n'); try { if (navigator.share) await navigator.share({ title, text }); else { await copy(text); toast.success('Receipt copied') } } catch { /* dismissed */ } }

  return (
    <div>
      <BackLink to="/bills">Back to bills</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_400px] gap-6">
        <section className="card self-start p-7">
          <div className="flex items-start gap-4">
            <m.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-green/60 bg-green/10 text-green shadow-[0_0_50px_-12px_#24c78a88]"><CircleCheck className="size-8" /></m.span>
            <div className="min-w-0 flex-1"><h2 className="font-display text-[26px] font-bold">{title}</h2><p className="mt-1 text-sm text-ink-3">{sub}</p></div>
            <Badge tone="green" icon={CircleCheck}>Completed</Badge>
          </div>

          {r.token && (
            <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-6 rounded-[16px] border border-gold/45 bg-[image:var(--hero-card)] px-6 py-6 text-center">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-gold">PREPAID TOKEN</p>
              <p className="mt-3 flex justify-center gap-8 font-mono text-[30px] font-bold tracking-wider">{r.token.split(' ').map((g, i) => (
                <m.span key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + i * 0.08 }}>{g}</m.span>
              ))}</p>
              <div className="mt-4 flex justify-center gap-2.5">
                {([[Copy, 'Copy token', () => { copy(r.token!.replace(/\s/g, '')); toast.success('Token copied') }], [Share2, 'Share', share], [MessageSquareText, 'Resend SMS', () => (LIVE ? toast('SMS resend is coming soon', { description: 'Copy or share the token for now.' }) : toast.success('Token sent by SMS', { description: 'Simulated — no SMS is sent in this prototype.' }))], [Printer, 'Print', () => window.print()]] as const).map(([I, l, f]) => (
                  <button key={l} type="button" onClick={f} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink/5 px-4 text-[13px] font-medium text-ink-2 hover:bg-ink/10 hover:text-ink"><I className="size-3.5" />{l}</button>
                ))}
              </div>
            </m.div>
          )}

          <div className="mt-6 border-t border-line pt-3">
            {r.units && <Row label="Units purchased" value={r.units} />}
            {r.holder && <Row label="Account name" value={r.holder} />}
            {r.plan && r.cat !== 'electricity' && <Row label="Plan" value={r.plan} />}
            <Row label="Amount" value={ngn(r.amount)} />
            <Row label="Convenience fee" value={ngn(r.fee)} />
            <Row label="Total debited" value={ngn(total)} />
            {r.cat === 'electricity' && <Row label="Tariff band" value="Band A" />}
            <Row label="Reference" value={<button type="button" onClick={() => { copy(r.id); toast.success('Reference copied') }} className="font-mono hover:text-gold">{r.id}</button>} />
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <h3 className="font-display text-[16px] font-semibold">What next</h3>
            <div className="mt-3 space-y-2.5">
              <Button block icon={saved ? Check : Bookmark} disabled={saved} onClick={() => { if (save(r)) toast.success('Saved as beneficiary', { description: 'Pay again from the bills page in one click.' }) }}>{saved ? 'Saved as beneficiary' : 'Save as beneficiary'}</Button>
              <Button block variant="outline" icon={Download} onClick={() => downloadText(`${r.id}.txt`, lines.join('\n'))}>Download receipt</Button>
              <Button block variant="outline" icon={Plus} onClick={() => nav('/bills')}>Pay another bill</Button>
            </div>
          </section>
          <section className="card p-5">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">WALLET AFTER PAYMENT</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="font-display text-[26px] font-bold num">{ngn(available)}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-red/12 px-2.5 py-1 text-xs font-semibold text-red"><ArrowDown className="size-3" />−{ngn(total)}</span>
            </div>
            {!LIVE && <p className="mt-1 text-xs text-ink-3">Simulated balance · prototype environment</p>}
          </section>
          <button type="button" onClick={() => nav('/messages?t=support')} className="flex w-full gap-3 rounded-[14px] border border-blue/30 bg-blue/[0.07] p-4 text-left hover:bg-blue/[0.1]">
            <LifeBuoy className="mt-0.5 size-4 shrink-0 text-blue" />
            <span><span className="block font-display text-[14px] font-semibold text-blue">{r.token ? 'Token not working?' : 'Payment not showing?'}</span><span className="mt-1 block text-[13px] leading-relaxed text-blue/85">Raise a ticket within 24 hours and we will re-query {r.cat === 'electricity' ? 'the disco' : r.provider} for you.</span></span>
          </button>
        </div>
      </div>
    </div>
  )
}

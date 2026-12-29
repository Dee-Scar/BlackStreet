import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { toast } from 'sonner'
import { Bookmark, Check, CircleCheck, Copy, MessageSquareText, Share2, X } from 'lucide-react'
import { MBottomAction, MIconBtn } from '@/components/mobile'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useServices, CAT_LABEL } from '@/store/services'
import { copy, fmtDate, fmtTime, ngn } from '@/lib/utils'
import { LIVE } from '@/lib/env'

/** M41.6 — Receipt & token */
export default function BillReceipt() {
  useTitle('Receipt')
  const { id } = useParams()
  const nav = useNavigate()
  const r = useServices((s) => s.receipts.find((x) => x.id === id))
  const save = useServices((s) => s.saveBeneficiary)
  const saved = useServices((s) => !!r && s.beneficiaries.some((b) => b.account === r.account && b.provider === r.provider))
  if (!r) return <Navigate to="/bills" replace />

  const title = r.cat === 'electricity' ? 'Electricity purchased' : r.cat === 'airtime' ? 'Airtime sent' : r.cat === 'data' ? 'Data bundle sent' : r.cat === 'cable' ? 'Subscription renewed' : `${CAT_LABEL[r.cat]} bill paid`
  const sub = r.cat === 'electricity' ? `${ngn(r.amount, 0)} of units added to meter ${r.account}.`
    : r.cat === 'airtime' || r.cat === 'data' ? `${ngn(r.amount, 0)} ${r.cat} sent to ${r.account} (${r.provider}).`
      : r.cat === 'cable' ? `${r.plan} is active on smartcard ${r.account}.` : `${ngn(r.amount, 0)} paid to ${r.provider}.`
  const shareText = `${title} — ${r.provider}${r.token ? `\nToken: ${r.token}` : ''}\nAmount: ${ngn(r.amount + r.fee)}\nRef: ${r.id}`

  return (
    <div>
      <div className="flex justify-end pt-[max(14px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav('/bills')} /></div>
      <div className="mt-4"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
      <h2 className="mt-5 text-center font-display text-[24px] font-bold">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">{sub}</p>

      {r.token && (
        <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="mt-5 rounded-[18px] border border-gold/40 bg-[image:var(--hero-card)] p-4 text-center">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-gold">PREPAID TOKEN</p>
          <p className="mt-2 flex justify-between font-mono text-[19px] font-bold tracking-wider">{r.token.split(' ').map((g, i) => (
            <m.span key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.08 }}>{g}</m.span>
          ))}</p>
          <div className="mt-3 flex justify-center gap-2">
            {[
              [Copy, 'Copy', () => { copy(r.token!.replace(/ /g, '')); toast.success('Token copied') }],
              [Share2, 'Share', () => { copy(shareText); toast.success('Receipt copied to share') }],
              [MessageSquareText, 'Resend SMS', () => (LIVE ? toast('SMS resend is coming soon', { description: 'Copy or share the token for now.' }) : toast.success('Token sent by SMS', { description: 'Simulated — no SMS is sent in this prototype.' }))],
            ].map(([I, l, f]) => {
              const Ic = I as typeof Copy
              return <button key={l as string} type="button" onClick={f as () => void} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink/5 px-3 text-[12px] font-medium text-ink-2 active:bg-ink/10"><Ic className="size-3.5" />{l as string}</button>
            })}
          </div>
        </m.div>
      )}

      <MDetails className="mt-4" rows={[
        ...(r.units ? [['Units', r.units] as [string, string]] : []),
        ...(r.plan && !r.units ? [['Package', r.plan] as [string, string]] : []),
        ['Amount paid', ngn(r.amount + r.fee)],
        ['Reference', <button key="ref" type="button" onClick={() => { copy(r.id); toast.success('Reference copied') }} className="inline-flex items-center gap-1.5 font-mono">{r.id}<Copy className="size-3.5 text-gold" /></button>],
        ['Date', `${fmtDate(r.at)} · ${fmtTime(r.at)}`],
      ]} />

      <MBottomAction>
        <button type="button" disabled={saved} onClick={() => { if (save(r)) toast.success('Saved as beneficiary', { description: 'Pay again from the bills screen in one tap.' }) }}
          className={mBtn.ghost + ' whitespace-nowrap bg-transparent text-[15px] disabled:opacity-60'}>
          {saved ? <Check className="size-[18px] text-green" /> : <Bookmark className="size-[18px]" />}{saved ? 'Saved' : 'Save biller'}
        </button>
        <button type="button" onClick={() => nav('/home')} className={mBtn.gold}><Check className="size-[18px]" />Done</button>
      </MBottomAction>
    </div>
  )
}

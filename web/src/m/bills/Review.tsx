import { useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { FlaskConical, Loader2, Lock, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { MBottomAction, MHeader, MSheet } from '@/components/mobile'
import { OtpInput } from '@/components/ui'
import { MDetails, mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices, billTitle } from '@/store/services'
import { ngn, sleep } from '@/lib/utils'
import { Note, WalletStrip } from './shared'
import { catIcon } from './Hub'
import { LIVE } from '@/lib/env'
import { withPin } from '@/lib/liveMoney'

/** M41.5 — Review payment */
export default function BillReview() {
  useTitle('Review payment')
  const nav = useNavigate()
  const d = useServices((s) => s.draft)
  const payBill = useServices((s) => s.payBill)
  const available = useApp((s) => s.wallet.available)
  const [busy, setBusy] = useState(false)
  const [pinOpen, setPinOpen] = useState(false)
  const [pin, setPin] = useState('')
  const pinSet = useApp((s) => s.user.pinSet)
  const payBillLive = useServices((s) => s.payBillLive)
  const paid = useRef(false)
  if (!d) return paid.current ? null : <Navigate to="/bills" replace />
  const total = d.amount + d.fee
  const short = total > available
  const I = catIcon(d.cat)
  const warn = d.cat === 'electricity' ? 'Check the meter number. Tokens cannot be reversed once issued by the disco.'
    : d.cat === 'airtime' || d.cat === 'data' ? 'Check the phone number. Airtime and data cannot be reversed once sent.'
      : 'Check the account details. Bill payments cannot be reversed once the biller confirms.'

  const pay = async () => {
    if (short) return toast.error('Not enough in your NGN wallet', { description: `You need ${ngn(total - available)} more.`, action: { label: 'Add funds', onClick: () => nav('/wallet/deposit') } })
    if (LIVE) { setPin(''); setPinOpen(true); return }
    setBusy(true)
    await sleep(1100)
    paid.current = true
    const r = payBill()
    if (r) nav(`/bills/receipt/${r.id}`, { replace: true })
  }

  const payLive = async () => {
    setBusy(true)
    try {
      const r = await withPin(pin, (p) => payBillLive(p))
      paid.current = true
      setPinOpen(false)
      if (r.status === 'processing') toast('Payment processing', { description: 'The biller is confirming — we’ll notify you.' })
      nav(`/bills/receipt/${r.id}`, { replace: true })
    } catch (e) {
      toast.error('Payment failed', { description: e instanceof Error ? e.message : String(e) })
      setPin('')
    }
    setBusy(false)
  }

  return (
    <div>
      <MHeader title="Review payment" back />
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">YOU ARE PAYING</p>
        <m.p initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-1 font-display text-[34px] font-bold tracking-[-0.02em] num">{ngn(total)}</m.p>
        {!LIVE && <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1 text-[11px] text-ink-3"><FlaskConical className="size-3" />Simulated payment</span>}
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-gold/12 text-gold"><I className="size-[18px]" /></span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold">{billTitle(d)}</span>
          <span className="block truncate text-xs text-ink-3">{d.cat === 'electricity' ? 'Meter' : d.cat === 'cable' ? 'Smartcard' : d.cat === 'airtime' || d.cat === 'data' ? d.provider : 'Account'} {d.account}{d.holder ? ` · ${d.holder}` : ''}</span>
        </span>
      </div>

      <MDetails className="mt-3" rows={[
        ['Amount', ngn(d.amount)],
        ['Convenience fee', d.fee ? ngn(d.fee) : 'Free', d.fee ? undefined : 'text-green'],
        ...(d.units ? [['Estimated units', d.units] as [string, string]] : []),
        [<span key="t" className="font-semibold text-ink">Total</span>, <span key="v" className="font-display text-[17px] font-bold text-gold">{ngn(total)}</span>],
      ]} />

      <div className="mt-3"><WalletStrip label="NGN wallet" chevron="down" /></div>
      {short && <Note tone="amber" className="mt-3">Your available balance is {ngn(available)}. Add funds to continue.</Note>}
      <Note tone="amber" className="mt-3">{warn}</Note>

      <MBottomAction>
        <button type="button" onClick={pay} disabled={busy} className={mBtn.gold}>
          {busy ? <Loader2 className="size-5 animate-spin" /> : <ShieldCheck className="size-[18px]" />}{busy ? 'Paying…' : `Pay ${ngn(total)}`}
        </button>
      </MBottomAction>

      <MSheet open={pinOpen} onClose={() => !busy && setPinOpen(false)}>
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><Lock className="size-5" /></span>
          <h3 className="mt-3 font-display text-lg font-bold">Pay {ngn(total)}</h3>
          <p className="mt-1 text-[13px] text-ink-2">{pinSet ? 'Enter your 4-digit transaction PIN.' : 'Create a 4-digit transaction PIN — you’ll use it for every payment.'}</p>
          <div className="mt-5 flex justify-center"><OtpInput length={4} value={pin} onChange={setPin} mask autoFocus size={52} /></div>
          <button type="button" disabled={pin.length < 4 || busy} onClick={payLive} className={mBtn.gold + ' mt-6 w-full flex-none'}>
            {busy ? <Loader2 className="size-5 animate-spin" /> : <ShieldCheck className="size-[18px]" />}{busy ? 'Paying…' : 'Confirm payment'}
          </button>
        </div>
      </MSheet>
    </div>
  )
}

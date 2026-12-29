import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { m } from 'motion/react'
import { CreditCard, Landmark, Hash, Smartphone, ShieldCheck, Loader2, ArrowRight, Info, MailWarning } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useLive } from '@/store/liveState'
import { useTitle } from '@/store/shell'
import { MHeader } from '@/components/mobile'
import { BigAmount, Presets } from '@/m/bills/shared'
import { cn, ngn } from '@/lib/utils'
import { liveErr } from '@/lib/liveMoney'

const TIER_MAX: Record<number, number> = { 1: 200_000, 2: 5_000_000, 3: 50_000_000 }
const RAILS = [
  { icon: CreditCard, t: 'Debit card', s: 'Visa, Mastercard, Verve' },
  { icon: Landmark, t: 'Bank transfer', s: 'Pay into a one-time account' },
  { icon: Hash, t: 'USSD', s: '*737#, *894# and more' },
  { icon: Smartphone, t: 'Bank app', s: 'Approve in your bank app' },
]

/** Live deposit: Paystack checkout → return here → server verifies and credits the wallet. */
export default function LiveDeposit({ desktop }: { desktop?: boolean }) {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const tier = useApp((s) => s.user.tier)
  const verified = useLive((s) => s.emailVerified)
  const [amount, setAmount] = useState(10_000)
  const [busy, setBusy] = useState(false)
  const returning = params.get('reference') ?? params.get('trxref')
  const [checking, setChecking] = useState(!!returning)
  useTitle('Deposit', 'Fund your naira wallet')

  useEffect(() => {
    if (!returning) return
    let off = false
    void (async () => {
      const { walletApi } = await import('@/lib/api')
      try {
        const r = await walletApi.depositVerify({ reference: returning })
        if (off) return
        if (r.status === 'success') {
          toast.success('Deposit received', { description: `${ngn(r.amount)} is in your wallet.` })
          nav(`/wallet/history/${returning}`, { replace: true })
          return
        }
        toast.error(r.status === 'abandoned' ? 'Payment was not completed' : `Payment ${r.status}`, { description: 'No money was taken. You can try again.' })
      } catch (e) {
        if (!off) toast.error('Could not confirm the payment', { description: await liveErr(e) })
      }
      if (!off) { setChecking(false); setParams({}, { replace: true }) }
    })()
    return () => { off = true }
  }, [returning]) // eslint-disable-line react-hooks/exhaustive-deps

  const max = TIER_MAX[tier] ?? TIER_MAX[1]!
  const err = amount < 100 ? 'Minimum deposit is ₦100' : amount > max ? `Tier ${tier} limit is ${ngn(max, 0)} per deposit` : ''

  const pay = async () => {
    if (err) return
    setBusy(true)
    try {
      const { walletApi } = await import('@/lib/api')
      const r = await walletApi.depositInit({ amount, callbackUrl: `${location.origin}/wallet/deposit` })
      location.assign(r.url)
    } catch (e) {
      toast.error('Could not start the payment', { description: await liveErr(e) })
      setBusy(false)
    }
  }

  if (checking) {
    return (
      <div className="grid min-h-[60vh] place-items-center text-center">
        <div>
          <Loader2 className="mx-auto size-8 animate-spin text-gold" />
          <p className="mt-4 font-display text-lg font-semibold">Confirming your payment…</p>
          <p className="mt-1 text-sm text-ink-3">This takes a few seconds. Don't close this page.</p>
        </div>
      </div>
    )
  }

  const body = (
    <>
      {!verified && (
        <div className="mb-4 flex gap-2.5 rounded-[14px] border border-amber/30 bg-amber-soft p-3.5 text-[13px] text-amber">
          <MailWarning className="mt-0.5 size-4 shrink-0" />
          <span>Verify your email before depositing. <button type="button" className="font-semibold underline" onClick={() => nav('/verify-email')}>Verify now</button></span>
        </div>
      )}
      <p className="mb-2 text-[13px] text-ink-2">Amount</p>
      <BigAmount value={amount} onChange={setAmount} hint={<span className="text-[12px] text-ink-3">NGN</span>} />
      {err ? <p className="mt-2 text-xs text-red">{err}</p> : <p className="mt-2 text-xs text-ink-3">Tier {tier} · up to {ngn(max, 0)} per deposit</p>}
      <Presets values={[5000, 10000, 50000, 100000]} value={amount} onPick={setAmount} />

      <p className="mt-6 mb-2 text-[13px] text-ink-2">Pay with</p>
      <div className={cn('grid gap-2.5', desktop ? 'grid-cols-2' : 'grid-cols-2')}>
        {RAILS.map((r, i) => (
          <m.div key={r.t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-[14px] border border-line bg-surface p-3.5">
            <r.icon className="size-5 text-gold" />
            <p className="mt-2 text-[13.5px] font-semibold">{r.t}</p>
            <p className="text-[11.5px] text-ink-3">{r.s}</p>
          </m.div>
        ))}
      </div>

      <div className="mt-4 flex gap-2.5 rounded-[14px] border border-blue/30 bg-blue-soft p-3.5 text-[13px] text-blue">
        <Info className="mt-0.5 size-4 shrink-0" />You'll finish on Paystack's secure checkout, then come straight back here. Your wallet is credited the moment Paystack confirms.
      </div>

      <button type="button" disabled={!!err || busy || !verified} onClick={pay}
        className="mt-6 flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-gold font-display text-[16px] font-semibold text-on-gold transition-transform active:scale-[0.98] disabled:opacity-40">
        {busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}Pay {ngn(amount, 0)} with Paystack
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink-3"><ShieldCheck className="size-3.5 text-green" />Secured by Paystack · PCI-DSS Level 1</p>
    </>
  )

  if (desktop) return <div className="mx-auto max-w-[560px]"><div className="card p-7">{body}</div></div>
  return <div><MHeader title="Deposit" back="/wallet" /><div className="mt-2">{body}</div></div>
}

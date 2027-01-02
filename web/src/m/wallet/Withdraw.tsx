import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleHelp, Landmark, ChevronDown, ArrowRight, Check, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { OtpInput } from '@/components/ui'
import { MAmount, MBottomAction, MHeader, MIconBtn, MLabel, MSheet } from '@/components/mobile'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { PayoutCodeInput, confirmPayoutCode, usePayoutOn } from '@/components/live/PayoutCode'
import { payoutFee, withPin, liveErr } from '@/lib/liveMoney'

const FEE = 52.5

export default function MWithdraw() {
  const nav = useNavigate()
  const w = useApp((s) => s.wallet)
  const user = useApp((s) => s.user)
  const banks = useApp((s) => s.bankAccounts)
  const withdraw = useApp((s) => s.withdraw)
  const [amt, setAmt] = useState('400,000')
  const [pct, setPct] = useState<number | null>(null)
  const [bankId, setBankId] = useState(banks.find((b) => b.isDefault)?.id ?? banks[0]?.id)
  const [pick, setPick] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [pin, setPin] = useState('')
  const [code, setCode] = useState('')
  const needCode = usePayoutOn() && LIVE
  const [busy, setBusy] = useState(false)
  useTitle('Withdraw')

  const bank = banks.find((b) => b.id === bankId)
  const n = parseAmount(amt)
  const fee = LIVE ? payoutFee(n) : FEE
  const err = n <= 0 ? 'Enter an amount' : n < 1000 ? 'Minimum withdrawal is ₦1,000' : n + fee > w.available ? 'More than your available balance' : !bank ? 'Add a bank account first' : ''
  const setPercent = (p: number) => { setPct(p); setAmt(formatInputAmount(String(Math.floor(p === 1 ? w.available - fee : w.available * p)))) }

  return (
    <div>
      <MHeader title="Withdraw" back="/wallet" right={<MIconBtn icon={CircleHelp} label="Help" className="border-0 bg-transparent" onClick={() => nav('/messages?t=support')} />} />
      <MAmount label="Amount to withdraw" value={amt} onChange={(v) => { setPct(null); setAmt(formatInputAmount(v)) }}
        hint={err && n > 0 ? <span className="text-red">{err}</span> : <>Available {ngn(w.available)}</>} />

      <div className="mt-3 grid grid-cols-4 gap-2">
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <button key={p} type="button" onClick={() => setPercent(p)}
            className={cn('h-10 rounded-full border text-[13px] font-semibold transition-colors', pct === p ? 'border-gold/70 bg-gold/[0.08] text-gold' : 'border-line text-ink-2')}>
            {p === 1 ? 'Max' : `${p * 100}%`}
          </button>
        ))}
      </div>

      <MLabel className="mt-5">Withdraw to</MLabel>
      <button type="button" onClick={() => setPick(true)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left">
        <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-gold"><Landmark className="size-[18px]" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{bank ? `${bank.bank} · ••••${bank.last4}` : 'Choose an account'}</span>
          <span className="block truncate text-xs text-ink-3">{user.name}{bank?.isDefault ? ' · default' : ''}</span>
        </span>
        <ChevronDown className="size-4 text-ink-3" />
      </button>

      <div className="mt-4 rounded-[16px] border border-line bg-surface px-4">
        {[
          ['Amount', ngn(n)], ['Transfer fee', ngn(fee)], ['Arrives in', 'Under 5 minutes'],
        ].map(([l, v]) => <div key={l} className="flex justify-between border-b border-line py-3 text-[13px]"><span className="text-ink-3">{l}</span><span className="font-medium num">{v}</span></div>)}
        <div className="flex justify-between py-3.5"><span className="font-semibold">You receive</span><span className="font-display font-bold text-gold num">{ngn(Math.max(0, n - fee))}</span></div>
      </div>

      <MBottomAction>
        <button type="button" disabled={!!err} onClick={() => { setPin(''); setCode(''); setConfirm(true) }}
          className="flex h-[54px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-gold font-display text-[16px] font-semibold text-on-gold transition-transform active:scale-[0.98] disabled:opacity-40">
          <ArrowRight className="size-[18px]" />Confirm withdrawal
        </button>
      </MBottomAction>

      <MSheet open={pick} onClose={() => setPick(false)} title="Withdraw to">
        <div className="space-y-2.5">
          {banks.map((b) => (
            <button key={b.id} type="button" onClick={() => { setBankId(b.id); setPick(false) }}
              className={cn('flex w-full items-center gap-3 rounded-[14px] border p-3.5 text-left', b.id === bankId ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}>
              <Landmark className="size-5 text-gold" /><span className="flex-1 font-semibold">{b.bank} · ••••{b.last4}</span>{b.id === bankId && <Check className="size-4 text-gold" />}
            </button>
          ))}
          <button type="button" onClick={() => nav('/settings/payments')} className="w-full py-3 text-[13px] font-semibold text-gold">+ Add bank account</button>
        </div>
      </MSheet>

      <MSheet open={confirm} onClose={() => setConfirm(false)}>
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><Lock className="size-5" /></span>
          <h3 className="mt-3 font-display text-lg font-bold">Confirm {ngn(n)}</h3>
          <p className="mt-1 text-[13px] text-ink-2">to {bank?.bank} ••••{bank?.last4}. {LIVE && !user.pinSet ? 'Create a 4-digit transaction PIN — you’ll use it for every payment.' : 'Enter your 4-digit PIN.'}</p>
          <div className="mt-5 flex justify-center"><OtpInput length={4} value={pin} onChange={setPin} mask autoFocus /></div>
          {needCode && <PayoutCodeInput value={code} onChange={setCode} size={42} />}
          <button type="button" disabled={pin.length < 4 || (needCode && code.length < 6) || busy}
            onClick={async () => {
              if (needCode && !(await confirmPayoutCode(code))) { setCode(''); return }
              setBusy(true)
              if (LIVE) {
                try {
                  const { walletApi } = await import('@/lib/api')
                  const r = await withPin(pin, (p) => walletApi.withdraw({ amount: n, bankId: bank!.id, pin: p }))
                  setConfirm(false); toast.success('Withdrawal on its way', { description: `${ngn(n)} to ${bank!.bank}` })
                  nav(`/wallet/history/${r.reference}`)
                } catch (e) { toast.error('Withdrawal failed', { description: await liveErr(e) }); setPin('') }
                setBusy(false); return
              }
              await sleep(900)
              const t = withdraw(n, fee, `${bank!.bank} ••••${bank!.last4}`)
              setBusy(false); setConfirm(false); toast.success('Withdrawal on its way', { description: `${ngn(n - fee)} to ${bank!.bank}` })
              nav(`/wallet/history/${t.id}`)
            }}
            className="mt-6 h-[52px] w-full rounded-[14px] bg-gold font-display font-semibold text-on-gold disabled:opacity-40">{busy ? 'Sending…' : 'Withdraw now'}</button>
        </div>
      </MSheet>
    </div>
  )
}

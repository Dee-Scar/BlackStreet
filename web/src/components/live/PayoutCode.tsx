import { useEffect, useState } from 'react'
import { KeyRound } from 'lucide-react'
import { toast } from 'sonner'
import { MSheet } from '@/components/mobile'
import { Button, Field, Modal, OtpInput } from '@/components/ui'
import { errMsg } from '@/lib/api'
import { usePayoutLock, setPayoutCode, removePayoutCode, checkPayoutCode, weakCode } from '@/lib/payoutLock'
import { reauth, usesPassword } from '@/lib/adminLock'

export type PayoutMode = 'on' | 'off' | 'change'
type Step = 'current' | 'new' | 'confirm' | 'forgot'

/** Turn the withdrawal passcode on, off, or change it. */
export function PayoutCodeSheet({ mode, open, onClose, mobile }: { mode: PayoutMode; open: boolean; onClose: () => void; mobile?: boolean }) {
  const [step, setStep] = useState<Step>('new')
  const [v, setV] = useState('')
  const [first, setFirst] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [pw, setPw] = useState('')
  const pass = usesPassword()

  useEffect(() => { if (open) { setStep(mode === 'on' ? 'new' : 'current'); setV(''); setFirst(''); setErr(''); setPw('') } }, [open, mode])

  const finish = async (code: string) => {
    setBusy(true)
    try {
      if (mode === 'off') { await removePayoutCode(); toast.success('Withdrawal passcode turned off') }
      else { await setPayoutCode(code); toast.success(mode === 'change' ? 'Withdrawal passcode changed' : 'Withdrawal passcode is on', { description: 'You’ll enter it on every withdrawal.' }) }
      onClose()
    } catch (e) { setErr(errMsg(e)); setV('') }
    setBusy(false)
  }

  useEffect(() => {
    if (v.length !== 6 || busy) return
    void (async () => {
      setErr('')
      if (step === 'current') {
        setBusy(true)
        try { await checkPayoutCode(v) } catch (e) { setErr(errMsg(e)); setV(''); setBusy(false); return }
        setBusy(false)
        if (mode === 'off') return finish(v)
        setStep('new'); setV(''); return
      }
      if (step === 'new') { if (weakCode(v)) return; setFirst(v); setStep('confirm'); setV(''); return }
      if (step === 'confirm') { if (v !== first) { setErr('Those didn’t match. Start again.'); setStep('new'); setV(''); setFirst(''); return } return finish(v) }
    })()
  }, [v]) // eslint-disable-line react-hooks/exhaustive-deps

  const forgot = async () => {
    setBusy(true)
    try { await reauth(pw); setBusy(false); if (mode === 'off') return finish(''); setStep('new'); setV('') }
    catch (e) { toast.error('Couldn’t confirm it’s you', { description: errMsg(e) }); setBusy(false) }
  }

  const title = step === 'current' ? 'Enter your withdrawal passcode' : step === 'forgot' ? 'Forgot your passcode?' : step === 'confirm' ? 'Enter it again' : mode === 'change' ? 'Choose a new passcode' : 'Create a withdrawal passcode'
  const sub = step === 'current' ? (mode === 'off' ? 'We need it before you can turn it off.' : 'We need it before you can change it.')
    : step === 'forgot' ? (pass ? 'Confirm it’s you with your account password.' : 'Confirm it’s you by signing in with Google again.')
    : step === 'confirm' ? 'Type the same 6 digits to confirm.' : '6 digits, different from your transaction PIN. You’ll enter it on every withdrawal.'

  const body = (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><KeyRound className="size-5" /></span>
      <h3 className="mt-3 font-display text-lg font-bold">{title}</h3>
      <p className="mt-1 text-[13px] text-ink-2">{sub}</p>
      {step === 'forgot' ? (
        <>
          {pass && <div className="mt-5 text-left"><Field label="Account password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></div>}
          <Button className="mt-5" block loading={busy} disabled={pass && !pw} onClick={() => void forgot()}>{pass ? 'Confirm' : 'Continue with Google'}</Button>
          <button type="button" onClick={() => setStep('current')} className="mt-3 text-sm font-medium text-gold">Back</button>
        </>
      ) : (
        <>
          <div className="mt-5 flex justify-center"><OtpInput key={step} length={6} value={v} onChange={(x) => { setErr(''); setV(x) }} mask autoFocus size={mobile ? 46 : 52} error={!!err || (step === 'new' && weakCode(v))} /></div>
          {step === 'new' && weakCode(v) && <p className="mt-2 text-xs text-red">That passcode is too easy to guess.</p>}
          {err && <p className="mt-2 text-xs text-red">{err}</p>}
          {busy && <p className="mt-2 text-xs text-ink-3">Checking…</p>}
          {step === 'current' && <button type="button" onClick={() => { setStep('forgot'); setErr('') }} className="mt-4 text-sm font-medium text-gold">Forgot passcode?</button>}
        </>
      )}
    </div>
  )
  return mobile ? <MSheet open={open} onClose={onClose}>{body}</MSheet> : <Modal open={open} onClose={onClose} width={440}>{body}</Modal>
}

/** Settings switch state for the withdrawal passcode. */
export function usePayoutSwitch() {
  const lock = usePayoutLock((s) => s.lock)
  const loaded = usePayoutLock((s) => s.loaded)
  const [mode, setMode] = useState<PayoutMode | null>(null)
  return { on: !!lock, loaded, mode, open: (m: PayoutMode) => setMode(m), close: () => setMode(null), toggle: (v: boolean) => setMode(v ? 'on' : 'off') }
}

/** True when payouts need the passcode. */
export const usePayoutOn = () => usePayoutLock((s) => !!s.lock)

/** The extra 6-digit box shown on the withdraw confirm step. */
export function PayoutCodeInput({ value, onChange, size = 46 }: { value: string; onChange: (v: string) => void; size?: number }) {
  return (
    <div className="mt-5">
      <p className="mb-2.5 text-[13px] text-ink-2">Withdrawal passcode</p>
      <div className="flex justify-center"><OtpInput length={6} value={value} onChange={onChange} mask autoFocus={false} size={size} /></div>
    </div>
  )
}

/** Checks the passcode before a payout. Returns false (with a toast) if it's wrong. */
export async function confirmPayoutCode(code: string) {
  try { await checkPayoutCode(code); return true } catch (e) { toast.error('Withdrawal not sent', { description: errMsg(e) }); return false }
}

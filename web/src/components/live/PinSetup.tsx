import { useEffect, useState } from 'react'
import { Fingerprint, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { LIVE, SPARK } from '@/lib/env'
import { SparkNote, SPARK_PAY } from './SparkNote'
import { MSheet } from '@/components/mobile'
import { Modal, OtpInput } from '@/components/ui'

const weak = (p: string) => p.length === 4 && (/^(\d)\1+$/.test(p) || '0123456789'.includes(p) || '9876543210'.includes(p))

/**
 * Create or change the 4-digit transaction PIN. In live mode the PIN is hashed
 * server-side and changing it needs the current one.
 */
export function PinSetup({ open, onClose, mobile }: { open: boolean; onClose: () => void; mobile?: boolean }) {
  const pinSet = useApp((s) => s.user.pinSet)
  const [step, setStep] = useState<'current' | 'new'>('new')
  const [current, setCurrent] = useState('')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setStep(LIVE && pinSet ? 'current' : 'new'); setCurrent(''); setPin(''); setErr('')
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (pin.length < 4 || weak(pin)) return
    setBusy(true); setErr('')
    try {
      if (LIVE) {
        const { accountApi } = await import('@/lib/api')
        await accountApi.setPin({ pin, current: pinSet ? current : undefined })
        useApp.setState((s) => ({ user: { ...s.user, pinSet: true } }))
      } else useApp.getState().setPin()
      toast.success(pinSet ? 'Transaction PIN changed' : 'Transaction PIN set', { description: 'You’ll enter it for withdrawals, transfers and bills.' })
      onClose()
    } catch (e) {
      const { errMsg } = await import('@/lib/api')
      const m = errMsg(e)
      setErr(m); setPin('')
      if (/wrong pin|too many/i.test(m)) { setStep('current'); setCurrent('') }
    }
    setBusy(false)
  }

  const isCur = step === 'current'
  const v = isCur ? current : pin
  const body = SPARK ? <SparkNote title="Transaction PIN" text={SPARK_PAY} onClose={onClose} /> : (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><Fingerprint className="size-5" /></span>
      <h3 className="mt-3 font-display text-lg font-bold">{isCur ? 'Enter your current PIN' : pinSet ? 'Choose a new PIN' : 'Create your transaction PIN'}</h3>
      <p className="mt-1 text-[13px] text-ink-2">{isCur ? 'We need it before you can change it.' : 'Four digits. Avoid birthdays, repeats and sequences.'}</p>
      <div className="mt-5 flex justify-center">
        <OtpInput key={step} length={4} value={v} onChange={(x) => { setErr(''); isCur ? setCurrent(x) : setPin(x) }} mask autoFocus size={mobile ? 56 : 62} error={!!err || (!isCur && weak(pin))} />
      </div>
      {!isCur && weak(pin) && <p className="mt-2 text-xs text-red">That PIN is too easy to guess.</p>}
      {err && <p className="mt-2 text-xs text-red">{err}</p>}
      <button type="button" disabled={v.length < 4 || busy || (!isCur && weak(pin))} onClick={() => (isCur ? setStep('new') : save())}
        className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-gold font-display font-semibold text-on-gold disabled:opacity-40">
        {busy && <Loader2 className="size-4 animate-spin" />}{isCur ? 'Continue' : 'Save PIN'}
      </button>
    </div>
  )
  return mobile ? <MSheet open={open} onClose={onClose}>{body}</MSheet> : <Modal open={open} onClose={onClose} width={420}>{body}</Modal>
}

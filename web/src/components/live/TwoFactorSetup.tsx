import { useEffect, useState } from 'react'
import { Copy, Loader2, ShieldCheck, Smartphone } from 'lucide-react'
import { toast } from 'sonner'
import type { TotpSecret } from 'firebase/auth'
import { useApp } from '@/store/app'
import { MSheet } from '@/components/mobile'
import { Modal, OtpInput } from '@/components/ui'
import { copy } from '@/lib/utils'
import { SPARK } from '@/lib/env'
import { SparkNote } from './SparkNote'

/**
 * Real TOTP two-factor enrolment (Google Authenticator, Authy, 1Password…).
 * Needs Identity Platform enabled on the Firebase project.
 */
export function TwoFactorSetup({ open, onClose, mobile }: { open: boolean; onClose: () => void; mobile?: boolean }) {
  const [secret, setSecret] = useState<TotpSecret | null>(null)
  const [key, setKey] = useState('')
  const [uri, setUri] = useState('')
  const [qr, setQr] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open || SPARK) return
    setSecret(null); setCode(''); setErr(''); setQr('')
    let off = false
    void (async () => {
      const { authApi, errMsg } = await import('@/lib/api')
      try {
        const s = await authApi.startTotp()
        if (off) return
        setSecret(s.secret); setKey(s.key); setUri(s.uri)
        const QR = await import('qrcode')
        setQr(await QR.toDataURL(s.uri, { margin: 1, width: 220, color: { dark: '#111111', light: '#ffffff' } }))
      } catch (e) { if (!off) setErr(errMsg(e)) }
    })()
    return () => { off = true }
  }, [open])

  const finish = async () => {
    if (!secret || code.length < 6) return
    setBusy(true)
    const { authApi, errMsg } = await import('@/lib/api')
    try {
      await authApi.finishTotp(secret, code)
      useApp.setState((s) => ({ user: { ...s.user, twoFA: true } }))
      toast.success('Two-factor authentication is on', { description: 'You’ll enter a code from your app each time you log in.' })
      onClose()
    } catch (e) { setErr(errMsg(e)); setCode('') }
    setBusy(false)
  }

  const body = SPARK ? <SparkNote title="Two-factor authentication" text="Authenticator-app sign-in is coming soon. Use a strong, unique password in the meantime." onClose={onClose} /> : (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><ShieldCheck className="size-5" /></span>
      <h3 className="mt-3 font-display text-lg font-bold">Turn on two-factor</h3>
      <p className="mt-1 text-[13px] text-ink-2">Scan with Google Authenticator, Authy or 1Password, then enter the 6-digit code it shows.</p>
      <div className="mx-auto mt-5 grid size-[200px] place-items-center rounded-[16px] bg-white p-2">
        {qr ? <img src={qr} alt="Two-factor QR code" className="size-full" /> : err ? null : <Loader2 className="size-6 animate-spin text-black/40" />}
      </div>
      {key && (
        <button type="button" onClick={() => { copy(key); toast.success('Setup key copied') }} className="mx-auto mt-3 flex max-w-full items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 font-mono text-[12px] text-ink-2">
          <span className="truncate">{key.match(/.{1,4}/g)?.join(' ')}</span><Copy className="size-3.5 shrink-0 text-gold" />
        </button>
      )}
      {uri && <a href={uri} className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Smartphone className="size-3.5" />Open in authenticator app</a>}
      <div className="mt-5 flex justify-center"><OtpInput length={6} value={code} onChange={setCode} size={44} autoFocus={false} error={!!err} /></div>
      {err && <p className="mt-3 text-[13px] text-red">{err}</p>}
      <button type="button" disabled={code.length < 6 || busy || !secret} onClick={finish}
        className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-gold font-display font-semibold text-on-gold disabled:opacity-40">
        {busy && <Loader2 className="size-4 animate-spin" />}Verify and turn on
      </button>
    </div>
  )
  return mobile ? <MSheet open={open} onClose={onClose}>{body}</MSheet> : <Modal open={open} onClose={onClose} width={440}>{body}</Modal>
}

/** Turns 2FA off (Firebase may ask the user to log in again first). */
export async function disableTwoFactor() {
  const { authApi, errMsg } = await import('@/lib/api')
  try {
    await authApi.disableTotp()
    useApp.setState((s) => ({ user: { ...s.user, twoFA: false } }))
    toast.warning('2FA turned off — your account is less secure')
  } catch (e) { toast.error('Could not turn off 2FA', { description: errMsg(e) }) }
}

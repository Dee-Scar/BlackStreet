import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { KeyRound, Mail, MailCheck, ArrowRight, TriangleAlert, Loader2 } from 'lucide-react'
import { MBottomAction } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { AuthScreen, AuthHead, MInput, emailOk } from './shared'
import { LIVE } from '@/lib/env'
import { liveSendReset } from '@/lib/authLive'

/** M26.5 — Reset your password */
export default function Forgot() {
  const [email, setEmail] = useState(useApp.getState().user.email)
  const [err, setErr] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()

  const send = async () => {
    if (!emailOk(email)) return setErr('Enter a valid email address.')
    setErr('')
    setLoading(true)
    if (LIVE) { const e2 = await liveSendReset(email); setLoading(false); if (e2) return setErr(e2); setSent(true); return }
    await sleep(800)
    sessionStorage.setItem('bs-reset-email', email)
    setLoading(false)
    setSent(true)
  }

  return (
    <AuthScreen>
      <AuthHead back="/login" icon={sent ? MailCheck : KeyRound} title={sent ? 'Check your email' : 'Reset your password'}
        sub={sent ? <>We sent a reset link to {email}. It works once and expires in 30 minutes.</> : 'Enter the email on your account and we’ll send a secure reset link.'} />
      <AnimatePresence mode="wait" initial={false}>
        {!sent ? (
          <m.div key="form" exit={{ opacity: 0, y: -6 }} className="mt-5">
            <MInput label="Email address" icon={Mail} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={err} />
          </m.div>
        ) : (
          <m.div key="sent" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-[14px] border border-line bg-surface p-4 text-[13.5px] text-ink-2">
            Didn’t get it? Check spam, or <button type="button" className="font-semibold text-gold" onClick={() => setSent(false)}>try another email</button>.
            {!LIVE && <p className="mt-2 text-xs text-ink-3">Prototype: tap “Open reset link” to continue.</p>}
          </m.div>
        )}
      </AnimatePresence>
      <div className="mt-4 flex gap-3 rounded-[14px] border border-amber/30 bg-amber/10 p-4 text-[13.5px] leading-snug text-amber">
        <TriangleAlert className="mt-px size-[18px] shrink-0" />Withdrawals are paused for 24 hours after a password reset.
      </div>
      <div className="h-16" />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" onClick={sent ? () => nav(LIVE ? '/login' : '/reset') : send} disabled={loading} className={mBtn.gold}>
            {loading ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}{sent ? (LIVE ? 'Back to log in' : 'Open reset link') : 'Send reset link'}
          </button>
          <button type="button" onClick={() => nav('/login')} className={mBtn.ghost + ' bg-transparent'}>Back to log in</button>
        </div>
      </MBottomAction>
    </AuthScreen>
  )
}

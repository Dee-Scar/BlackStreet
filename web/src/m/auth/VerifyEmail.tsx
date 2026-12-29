import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MailCheck, ArrowRight, Clock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { MBottomAction } from '@/components/mobile'
import { OtpInput } from '@/components/ui'
import { mBtn } from '@/m/p2p/shared'
import { useApp } from '@/store/app'
import { mmss, sleep } from '@/lib/utils'
import { useResend } from '@/pages/auth/VerifyEmail'
import { AuthScreen, AuthHead, otpSize } from './shared'
import { LIVE } from '@/lib/env'
import { useLiveVerify } from '@/lib/authLive'

/** M26.2 — Check your inbox */
export default function VerifyEmail() {
  if (LIVE) return <LiveVerify />
  return <DemoVerify />
}

function LiveVerify() {
  const nav = useNavigate()
  const v = useLiveVerify(() => nav('/onboarding/focus'))
  return (
    <AuthScreen>
      <AuthHead back="/signup" icon={MailCheck} title="Check your inbox" sub={<>We sent a verification link to {v.email || 'your email'}. Open it on any device — this screen continues by itself.</>} />
      <div className="mt-6 flex items-center gap-3 rounded-[14px] border border-line bg-surface p-4 text-[13.5px] text-ink-2">
        <Loader2 className="size-4 shrink-0 animate-spin text-gold" />Waiting for you to open the link…
      </div>
      <div className="mt-4 flex items-center gap-2 text-[13px] text-ink-3">
        <Clock className="size-3.5" />
        {v.left > 0 ? <>Resend link in {mmss(v.left)}</> : <button type="button" className="font-semibold text-gold" onClick={v.resend}>Resend link</button>}
      </div>
      <p className="mt-6 text-xs text-ink-3">Not there? Check spam or promotions.</p>
      <div className="h-16" />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" onClick={v.check} disabled={v.checking} className={mBtn.gold}>
            {v.checking ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}I've verified my email
          </button>
          <button type="button" onClick={() => nav('/signup')} className={mBtn.ghost + ' bg-transparent'}>Use a different email</button>
        </div>
      </MBottomAction>
    </AuthScreen>
  )
}

function DemoVerify() {
  const email = useApp((s) => s.user.email)
  const [code, setCode] = useState('')
  const [err, setErr] = useState(false)
  const [loading, setLoading] = useState(false)
  const [left, reset] = useResend(47)
  const nav = useNavigate()

  const verify = async () => {
    if (code.length < 6) { setErr(true); setTimeout(() => setErr(false), 500); return }
    setLoading(true)
    await sleep(700)
    toast.success('Email confirmed', { description: 'Welcome to BlackStreet.' })
    nav('/onboarding/focus')
  }
  useEffect(() => { if (code.length === 6) verify() }, [code]) // eslint-disable-line

  return (
    <AuthScreen>
      <AuthHead back="/signup" icon={MailCheck} title="Check your inbox" sub={<>We sent a 6-digit code to {email}. It expires in 10 minutes.</>} />
      <div className="mt-6"><OtpInput value={code} onChange={setCode} error={err} size={otpSize()} /></div>
      <div className="mt-4 flex items-center gap-2 text-[13px] text-ink-3">
        <Clock className="size-3.5" />
        {left > 0 ? <>Resend code in {mmss(left)}</>
          : <button type="button" className="font-semibold text-gold" onClick={() => { reset(); toast('New code sent', { description: `Check ${email}.` }) }}>Resend code</button>}
      </div>
      <p className="mt-6 text-xs text-ink-3">Prototype: any six digits will work.</p>
      <div className="h-16" />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" onClick={verify} disabled={loading} className={mBtn.gold}>
            {loading ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}Verify email
          </button>
          <button type="button" onClick={() => nav('/signup')} className={mBtn.ghost + ' bg-transparent'}>Use a different email</button>
        </div>
      </MBottomAction>
    </AuthScreen>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout, AuthTitle } from './AuthLayout'
import { Button, Notice, OtpInput } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { mmss, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { useLiveVerify } from '@/lib/authLive'

export function useResend(start = 42) {
  const [left, setLeft] = useState(start)
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t) }, [left])
  return [left, () => setLeft(start)] as const
}

export default function VerifyEmail() {
  if (LIVE) return <LiveVerify />
  return <DemoVerify />
}

function LiveVerify() {
  const nav = useNavigate()
  const v = useLiveVerify(() => nav('/onboarding/focus'))
  return (
    <AuthLayout>
      <AuthTitle back={{ to: '/signup', label: 'Back' }} title="Check your email" sub={<>We sent a verification link to {v.email || 'your email'}. Open it on any device — this page continues by itself.</>} />
      <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface-2 p-4 text-sm text-ink-2"><Loader2 className="size-4 shrink-0 animate-spin text-gold" />Waiting for you to open the link…</div>
      <Button block icon={ShieldCheck} loading={v.checking} onClick={v.check} className="group mt-6">I've verified my email<Shine /></Button>
      <p className="mt-6 text-center text-sm text-ink-3">
        Didn’t get it?{' '}
        {v.left > 0 ? <span className="font-mono">Resend in {mmss(v.left).replace(/^0/, '')}</span> : <button className="font-semibold text-gold" onClick={v.resend}>Resend link</button>}
      </p>
      <Notice className="mt-6" title="Not in your inbox?">Check spam or promotions — the email comes from your BlackStreet Firebase project sender.</Notice>
    </AuthLayout>
  )
}

function DemoVerify() {
  const email = useApp((s) => s.user.email)
  const [code, setCode] = useState('')
  const [err, setErr] = useState(false)
  const [loading, setLoading] = useState(false)
  const [left, reset] = useResend()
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
    <AuthLayout>
      <AuthTitle back={{ to: '/signup', label: 'Back' }} title="Check your email" sub={<>We sent a 6-digit code to {email}. It expires in 10 minutes.</>} />
      <OtpInput value={code} onChange={setCode} error={err} />
      <Button block icon={ShieldCheck} loading={loading} onClick={verify} className="group mt-6">Verify and continue<Shine /></Button>
      <p className="mt-6 text-center text-sm text-ink-3">
        Didn’t get it?{' '}
        {left > 0 ? <span className="font-mono">Resend in {mmss(left).replace(/^0/, '')}</span>
          : <button className="font-semibold text-gold" onClick={() => { reset(); toast('New code sent', { description: `Check ${email}` }) }}>Resend code</button>}
      </p>
      <Notice className="mt-6" title="Not in your inbox?">Check spam or promotions. Codes come from no-reply@blackstreet.africa. <span className="text-ink-3">(Prototype: any 6 digits work.)</span></Notice>
    </AuthLayout>
  )
}

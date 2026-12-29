import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout, AuthTitle } from './AuthLayout'
import { Button, Checkbox, Notice, OtpInput } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { liveMfa } from '@/lib/authLive'

export default function TwoFactor() {
  const login = useApp((s) => s.login)
  const onboarded = useApp((s) => s.onboarded)
  const nav = useNavigate()
  const loc = useLocation()
  const [code, setCode] = useState('')
  const [trust, setTrust] = useState(false)
  const [err, setErr] = useState(false)
  const [loading, setLoading] = useState(false)

  const go = async () => {
    if (code.length < 6) { setErr(true); setTimeout(() => setErr(false), 500); return }
    setLoading(true)
    if (LIVE) { const e2 = await liveMfa(code, nav, (loc.state as { from?: string } | null)?.from); if (e2) { toast.error(e2); setLoading(false); setCode('') } return }
    await sleep(600)
    login(sessionStorage.getItem('bs-login-email') ?? undefined)
    useApp.getState().setOnboarded(true)
    toast.success('Signed in', { description: trust ? 'This device is trusted for 30 days.' : 'Welcome back.' })
    nav((loc.state as { from?: string })?.from ?? (onboarded ? '/home' : '/home'), { replace: true })
  }
  useEffect(() => { if (code.length === 6) go() }, [code]) // eslint-disable-line

  return (
    <AuthLayout>
      <AuthTitle back={{ to: '/login', label: 'Back' }} title="Two-factor code" sub="Open your authenticator app and enter the 6-digit code for BlackStreet." />
      <OtpInput value={code} onChange={setCode} error={err} />
      {!LIVE && <Checkbox checked={trust} onChange={setTrust} className="mt-5">Trust this device for 30 days</Checkbox>}
      <Button block icon={ShieldCheck} loading={loading} onClick={go} className="group mt-5">Verify and log in<Shine /></Button>
      <p className="mt-6 text-center text-sm text-ink-3">Lost your device? <button className="font-semibold text-gold" onClick={() => toast('Lost your authenticator?', { description: LIVE ? 'Contact support from your registered email to recover your account.' : 'Enter any 6 digits in this prototype.' })}>Use a backup code</button></p>
      <Notice className="mt-6" tone="gold" icon={ShieldAlert} title="Nobody from BlackStreet will ask for this code">Not support, not an agent, not a seller. Anyone who asks is trying to take your account.</Notice>
    </AuthLayout>
  )
}

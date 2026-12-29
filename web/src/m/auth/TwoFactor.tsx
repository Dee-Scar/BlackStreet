import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ShieldCheck, ArrowRight, Smartphone, Loader2 } from 'lucide-react'
import { MBottomAction } from '@/components/mobile'
import { OtpInput } from '@/components/ui'
import { mBtn } from '@/m/p2p/shared'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { AuthScreen, AuthHead, otpSize } from './shared'
import { LIVE } from '@/lib/env'
import { liveMfa } from '@/lib/authLive'

const deviceName = () => {
  const ua = navigator.userAgent
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua)) return 'iPad'
  if (/Android/.test(ua)) return 'Android phone'
  return 'this device'
}

/** M26.4 — Two-factor code */
export default function TwoFactor() {
  const login = useApp((s) => s.login)
  const nav = useNavigate()
  const loc = useLocation()
  const [code, setCode] = useState('')
  const [recovery, setRecovery] = useState(false)
  const [err, setErr] = useState(false)
  const [loading, setLoading] = useState(false)
  const len = recovery ? 8 : 6

  const go = async () => {
    if (code.length < len) { setErr(true); setTimeout(() => setErr(false), 500); return }
    setLoading(true)
    if (LIVE) { const e2 = await liveMfa(code, nav, (loc.state as { from?: string } | null)?.from); if (e2) { toast.error(e2); setLoading(false); setCode('') } return }
    await sleep(600)
    login(sessionStorage.getItem('bs-login-email') ?? undefined)
    useApp.getState().setOnboarded(true)
    toast.success('Signed in', { description: 'Welcome back.' })
    nav((loc.state as { from?: string })?.from ?? '/home', { replace: true })
  }
  useEffect(() => { if (code.length === len) go() }, [code]) // eslint-disable-line

  return (
    <AuthScreen>
      <AuthHead back="/login" icon={ShieldCheck} title="Two-factor code"
        sub={recovery ? 'Enter one of the 8-digit recovery codes you saved when you turned on 2FA.' : 'Open your authenticator app and enter the current 6-digit code.'} />
      <div className="mt-6">
        <OtpInput key={len} length={len} value={code} onChange={setCode} error={err} size={recovery ? Math.floor(otpSize() * 0.78) : otpSize()} />
      </div>
      <div className="mt-5 flex h-[46px] items-center gap-3 rounded-[12px] border border-line bg-surface px-3.5 text-[13px] text-ink-3">
        <Smartphone className="size-4" />Signing in on {deviceName()} · Lagos, NG
      </div>
      {!LIVE && <p className="mt-5 text-xs text-ink-3">Prototype: any {len} digits will work.</p>}
      <div className="h-10" />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col items-center gap-3">
          <button type="button" onClick={go} disabled={loading} className={mBtn.gold + ' w-full flex-none'}>
            {loading ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}Verify and continue
          </button>
          {!LIVE && <button type="button" onClick={() => { setRecovery(!recovery); setCode('') }} className="text-sm font-medium text-gold">
            {recovery ? 'Use my authenticator app' : 'Use a recovery code instead'}
          </button>}
        </div>
      </MBottomAction>
      <div className="h-8" />
    </AuthScreen>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Mail, Lock, ArrowRight, ScanFace, Loader2 } from 'lucide-react'
import { BMark } from '@/components/brand'
import { mBtn } from '@/m/p2p/shared'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { AuthScreen, AuthHead, MInput, MCheck, emailOk } from './shared'
import { LIVE } from '@/lib/env'
import { liveLogin } from '@/lib/authLive'

/** M26.3 — Welcome back */
export default function Login() {
  const user = useApp((s) => s.user)
  const login = useApp((s) => s.login)
  const nav = useNavigate()
  const [email, setEmail] = useState(user.email)
  const [pw, setPw] = useState('')
  const [keep, setKeep] = useState(true)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState<'pw' | 'face' | null>(null)

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!emailOk(email)) return setErr('Enter a valid email address.')
    if (pw.length < 6) return setErr(LIVE ? 'Enter your password.' : 'Enter your password (any 6+ characters in this prototype).')
    setErr('')
    setLoading('pw')
    if (LIVE) { const e2 = await liveLogin(email, pw, nav); if (e2) { setErr(e2); setLoading(null) } return }
    await sleep(650)
    sessionStorage.setItem('bs-login-email', email)
    nav('/2fa')
  }

  const faceId = async () => {
    setLoading('face')
    await sleep(1100)
    login(email)
    useApp.getState().setOnboarded(true)
    toast.success('Signed in with Face ID', { description: 'Welcome back.' })
    nav('/home', { replace: true })
  }

  return (
    <AuthScreen className="flex flex-col">
      <AuthHead back="/" logo={<BMark size={46} className="rounded-[12px]" />} title="Welcome back" sub="Log in to pick up where you left off." />
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <MInput label="Email address" icon={Mail} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <MInput label="Password" icon={Lock} password autoComplete="current-password" placeholder="Your password" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <p className="text-xs text-red">{err}</p>}
        <div className="flex items-center justify-between">
          <MCheck checked={keep} onChange={setKeep}>Keep me signed in</MCheck>
          <Link to="/forgot" className="text-[13.5px] font-medium text-gold">Forgot password?</Link>
        </div>
        <button type="submit" disabled={!!loading} className={mBtn.gold + ' w-full'}>
          {loading === 'pw' ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}Log in
        </button>
      </form>
      {!LIVE && (<>
      <div className="my-5 flex items-center gap-4 text-xs text-ink-3"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <button type="button" onClick={faceId} disabled={!!loading} className={mBtn.ghost + ' w-full flex-none bg-transparent'}>
        {loading === 'face' ? <Loader2 className="size-5 animate-spin" /> : <ScanFace className="size-[18px]" />}Continue with Face ID
      </button>
      </>)}
      <p className="mt-auto pt-10 pb-[max(20px,env(safe-area-inset-bottom))] text-center text-sm text-ink-3">
        New to BlackStreet? <Link to="/signup" className="font-semibold text-gold">Create account</Link>
      </p>
    </AuthScreen>
  )
}

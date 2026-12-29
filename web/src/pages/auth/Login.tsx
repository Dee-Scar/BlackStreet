import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight } from 'lucide-react'
import { AuthLayout, AuthTitle, SocialButtons } from './AuthLayout'
import { Button, Checkbox, Field } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { liveLogin } from '@/lib/authLive'

export default function Login() {
  const user = useApp((s) => s.user)
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState(user.email)
  const [pw, setPw] = useState('')
  const [keep, setKeep] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.')
    if (pw.length < 6) return setErr(LIVE ? 'Enter your password.' : 'Enter your password (any 6+ characters in this prototype).')
    setErr('')
    setLoading(true)
    if (LIVE) { const e2 = await liveLogin(email, pw, nav, (loc.state as { from?: string } | null)?.from); if (e2) { setErr(e2); setLoading(false) } return }
    await sleep(650)
    sessionStorage.setItem('bs-login-email', email)
    nav('/2fa')
  }

  return (
    <AuthLayout>
      <AuthTitle title="Welcome back" sub="Log in to pick up your orders, offers and wallet." />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email address" icon={Mail} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <Field label="Password" icon={Lock} type="password" placeholder="••••••••••••" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" autoFocus error={err || undefined} />
        <div className="flex items-center justify-between pt-1">
          <Checkbox checked={keep} onChange={setKeep}>Keep me logged in</Checkbox>
          <Link to="/forgot" className="text-[13px] font-semibold text-gold hover:underline">Forgot password?</Link>
        </div>
        <Button type="submit" block icon={ArrowRight} loading={loading} className="group mt-2">Log in<Shine /></Button>
      </form>
      <SocialButtons />
      <p className="mt-7 text-center text-sm text-ink-3">New to BlackStreet? <Link to="/signup" className="font-semibold text-gold hover:underline">Create an account</Link></p>
    </AuthLayout>
  )
}

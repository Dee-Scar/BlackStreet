import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Phone, Lock, ArrowRight, Loader2 } from 'lucide-react'
import { MBottomAction } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { pwRules } from '@/pages/auth/Signup'
import { AuthScreen, AuthHead, MInput, MCheck, Strength, emailOk } from './shared'
import { LIVE } from '@/lib/env'
import { liveSignup } from '@/lib/authLive'
import { toast } from 'sonner'

/** M26.1 — Create account */
export default function Signup() {
  const signup = useApp((s) => s.signup)
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', phone: '', pw: '' })
  const [agree, setAgree] = useState(false)
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const ok = { name: f.name.trim().split(/\s+/).length >= 2, email: emailOk(f.email), phone: f.phone.replace(/\D/g, '').length >= 10, pw: pwRules(f.pw).slice(0, 2).every(Boolean) }
  const valid = Object.values(ok).every(Boolean) && agree

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    setTouched(true)
    if (!valid) return
    setLoading(true)
    if (LIVE) {
      const err = await liveSignup({ name: f.name.trim(), email: f.email.trim(), phone: f.phone, password: f.pw }, nav)
      if (err) { toast.error('Could not create account', { description: err }); setLoading(false) }
      return
    }
    await sleep(700)
    signup({ name: f.name.trim(), email: f.email.trim(), phone: f.phone })
    nav('/verify-email')
  }

  return (
    <AuthScreen>
      <AuthHead back="/" title="Create your account" sub="Takes about two minutes. You can verify your identity later." />
      <form onSubmit={submit} noValidate className="mt-5 space-y-4">
        <MInput label="Full name" icon={User} placeholder="Adeola Okafor" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })}
          ok={ok.name} error={touched && !ok.name && 'Enter your first and last name.'} />
        <MInput label="Email address" icon={Mail} type="email" inputMode="email" placeholder="you@example.com" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })}
          ok={ok.email} error={touched && !ok.email && 'Enter a valid email address.'} />
        <MInput label="Phone number" icon={Phone} type="tel" inputMode="tel" placeholder="+234 801 234 5678" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })}
          ok={ok.phone} error={touched && !ok.phone && 'Enter a valid phone number.'} />
        <MInput label="Password" icon={Lock} password placeholder="At least 10 characters" autoComplete="new-password" value={f.pw} onChange={(e) => setF({ ...f, pw: e.target.value })}
          error={touched && !ok.pw && 'At least 10 characters with a number and a symbol.'} />
        <Strength pw={f.pw} />
        <div className="pt-2">
          <MCheck checked={agree} onChange={setAgree}>I agree to the Terms of Service and the Escrow Trading Policy.</MCheck>
          {touched && !agree && <p className="mt-2 text-xs text-red">Please accept the terms to continue.</p>}
        </div>
        <button type="submit" hidden />
      </form>
      <div className="h-10" />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col items-center gap-3">
          <button type="button" onClick={() => submit()} disabled={loading} className={mBtn.gold + ' w-full flex-none'}>
            {loading ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}Create account
          </button>
          <p className="text-sm text-ink-3">Already registered? <Link to="/login" className="font-semibold text-gold">Log in</Link></p>
        </div>
      </MBottomAction>
      <div className="h-8" />
    </AuthScreen>
  )
}

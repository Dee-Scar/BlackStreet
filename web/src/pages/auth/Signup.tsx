import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Phone, Lock, ArrowRight } from 'lucide-react'
import { AuthLayout, AuthTitle, SocialButtons } from './AuthLayout'
import { Button, Checkbox, Field } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { liveSignup } from '@/lib/authLive'
import { toast } from 'sonner'

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)
export const pwRules = (p: string) => [p.length >= 10, /\d/.test(p) && /[^A-Za-z0-9]/.test(p), /[a-z]/.test(p) && /[A-Z]/.test(p)]

export default function Signup() {
  const signup = useApp((s) => s.signup)
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', phone: '', pw: '' })
  const [agree, setAgree] = useState(false)
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)
  const ok = { name: f.name.trim().split(' ').length >= 2, email: emailOk(f.email), phone: f.phone.replace(/\D/g, '').length >= 10, pw: pwRules(f.pw).slice(0, 2).every(Boolean) }
  const valid = Object.values(ok).every(Boolean) && agree

  const submit = async (e: FormEvent) => {
    e.preventDefault()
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
    <AuthLayout>
      <AuthTitle title="Create your account" sub="Takes about two minutes. You can browse offers right away and verify later." />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name" icon={User} placeholder="Adeola Okafor" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} valid={ok.name} error={touched && !ok.name && 'Enter your first and last name.'} autoComplete="name" />
        <Field label="Email address" icon={Mail} type="email" placeholder="adeola@example.com" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} valid={ok.email} error={touched && !ok.email && 'Enter a valid email address.'} autoComplete="email" />
        <Field label="Phone number" icon={Phone} placeholder="+234 801 234 5678" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} valid={ok.phone} error={touched && !ok.phone && 'Enter a valid phone number.'} autoComplete="tel" />
        <Field label="Password" icon={Lock} type="password" placeholder="••••••••••••" value={f.pw} onChange={(e) => setF({ ...f, pw: e.target.value })} hint="At least 10 characters with a number and a symbol." error={touched && !ok.pw && 'At least 10 characters with a number and a symbol.'} autoComplete="new-password" />
        <Checkbox checked={agree} onChange={setAgree} className="pt-1">I agree to the Terms of Service and the Escrow &amp; Dispute Policy.</Checkbox>
        {touched && !agree && <p className="text-xs text-red">Please accept the terms to continue.</p>}
        <Button type="submit" block size="md" icon={ArrowRight} loading={loading} className="group mt-2">Create account<Shine /></Button>
      </form>
      <SocialButtons />
      <p className="mt-7 text-center text-sm text-ink-3">Already have an account? <Link to="/login" className="font-semibold text-gold hover:underline">Log in</Link></p>
    </AuthLayout>
  )
}

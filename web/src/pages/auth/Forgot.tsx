import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Mail, Send, Lock, MailCheck, ArrowRight } from 'lucide-react'
import { AuthLayout, AuthTitle } from './AuthLayout'
import { Button, Field, Notice } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { liveSendReset } from '@/lib/authLive'

export default function Forgot() {
  const [email, setEmail] = useState(useApp.getState().user.email)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const nav = useNavigate()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.')
    setErr(''); setLoading(true)
    if (LIVE) { const e2 = await liveSendReset(email); setLoading(false); if (e2) return setErr(e2); setSent(true); return }
    await sleep(800)
    setLoading(false); setSent(true)
    sessionStorage.setItem('bs-reset-email', email)
  }

  return (
    <AuthLayout>
      <AuthTitle back={{ to: '/login', label: 'Back to log in' }} title="Reset your password" sub="Enter the email on your account and we’ll send a link to set a new password. The link works once and expires in 30 minutes." />
      <AnimatePresence mode="wait">
        {!sent ? (
          <m.form key="f" exit={{ opacity: 0, y: -8 }} onSubmit={submit} className="space-y-5" noValidate>
            <Field label="Email address" icon={Mail} type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={err || undefined} />
            <Button type="submit" block icon={Send} loading={loading} className="group">Send reset link<Shine /></Button>
          </m.form>
        ) : (
          <m.div key="s" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[14px] border border-green/50 bg-green/[0.06] p-5">
            <MailCheck className="size-6 text-green" />
            <p className="mt-3 font-display font-semibold">Reset link sent to {email}</p>
            <p className="mt-1 text-sm text-ink-2">{LIVE ? 'Open the link in that email to choose a new password. Check spam if it is not there in a minute.' : 'In this prototype, continue straight to setting a new password.'}</p>
            <Button className="mt-4" size="sm" icon={ArrowRight} onClick={() => nav(LIVE ? '/login' : '/reset')}>{LIVE ? 'Back to log in' : 'Open reset link'}</Button>
          </m.div>
        )}
      </AnimatePresence>
      <Notice className="mt-6" tone="gold" icon={Lock} title="Open orders stay protected">Resetting your password does not cancel orders or move escrowed funds. Withdrawals pause for 24 hours afterwards.</Notice>
    </AuthLayout>
  )
}

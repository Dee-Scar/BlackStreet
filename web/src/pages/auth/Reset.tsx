import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { Lock, Check, CheckCircle2, Circle } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout, AuthTitle } from './AuthLayout'
import { Button, Field } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { cn, sleep } from '@/lib/utils'
import { pwRules } from './Signup'
import { LIVE } from '@/lib/env'
import { liveReset, resetCode } from '@/lib/authLive'

export default function Reset() {
  const email = sessionStorage.getItem('bs-reset-email') ?? useApp.getState().user.email
  const login = useApp((s) => s.login)
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [loading, setLoading] = useState(false)
  const rules = [...pwRules(pw), pw.length > 0 && pw !== 'password123!']
  const score = rules.filter(Boolean).length
  const labels = ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong']
  const match = pw2.length > 0 && pw === pw2
  const can = rules.slice(0, 3).every(Boolean) && match

  return (
    <AuthLayout>
      <AuthTitle title="Set a new password" sub={<>Resetting for {email}. Choose something you have not used on this account before.</>} />
      <div className="space-y-4">
        <Field label="New password" icon={Lock} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        <Field label="Confirm new password" icon={Lock} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} error={pw2.length > 0 && !match && 'Passwords don’t match.'} right={match ? <CheckCircle2 className="size-[18px] text-green" /> : undefined} />
      </div>
      <div className="mt-6 grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="h-1 overflow-hidden rounded-full bg-surface-3">
            <m.span className="block h-full bg-green" initial={false} animate={{ width: i < score ? '100%' : '0%' }} transition={{ duration: 0.35, delay: i * 0.05 }} />
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs"><span className="text-ink-3">Password strength</span><span className={cn('font-semibold', score >= 3 ? 'text-green' : 'text-amber')}>{labels[score]}</span></div>
      <ul className="mt-5 space-y-2 text-[13px]">
        {['At least 10 characters', 'One number and one symbol', 'Upper and lower case letters', 'Not a password you have used here before'].map((t, i) => (
          <li key={t} className={cn('flex items-center gap-2 transition-colors', rules[i] ? 'text-ink-2' : 'text-ink-3')}>
            {rules[i] ? <CheckCircle2 className="size-4 text-green" /> : <Circle className="size-4 [stroke-dasharray:3_3]" />}{t}
          </li>
        ))}
      </ul>
      <Button block icon={Check} disabled={!can} loading={loading} className="group mt-6" onClick={async () => {
        setLoading(true)
        if (LIVE) { const c = resetCode(); if (!c) { toast.error('Open the reset link from your email first.'); setLoading(false); return } const e2 = await liveReset(c, pw, nav); if (e2) { toast.error(e2); setLoading(false) } return }
        await sleep(700); login(email); toast.success('Password updated', { description: 'You were signed out of every other device.' }); nav('/home')
      }}>Save password and log in<Shine /></Button>
      <p className="mt-6 text-center text-xs text-ink-3">Saving signs you out of every other device.</p>
    </AuthLayout>
  )
}

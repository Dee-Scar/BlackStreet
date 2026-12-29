import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { toast } from 'sonner'
import { Lock, LockKeyhole, ArrowRight, CircleCheck, Circle, Loader2 } from 'lucide-react'
import { MBottomAction } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useApp } from '@/store/app'
import { cn, sleep } from '@/lib/utils'
import { AuthScreen, AuthHead, MInput } from './shared'
import { LIVE } from '@/lib/env'
import { liveReset, resetCode } from '@/lib/authLive'

/** M26.6 — Set a new password */
export default function Reset() {
  const email = sessionStorage.getItem('bs-reset-email') ?? useApp.getState().user.email
  const login = useApp((s) => s.login)
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [touched, setTouched] = useState(false)
  const [loading, setLoading] = useState(false)

  const local = email.split('@')[0]!.toLowerCase()
  const rules: [string, boolean][] = [
    ['At least 12 characters', pw.length >= 12],
    ['One uppercase and one number', /[A-Z]/.test(pw) && /\d/.test(pw)],
    ['One symbol', /[^A-Za-z0-9]/.test(pw)],
    ['No parts of your email', pw.length > 0 && !(local.length >= 3 && pw.toLowerCase().includes(local))],
  ]
  const allOk = rules.every(([, v]) => v)
  const match = pw2.length > 0 && pw === pw2

  const submit = async () => {
    setTouched(true)
    if (!allOk || !match) return
    setLoading(true)
    if (LIVE) {
      const c = resetCode()
      if (!c) { toast.error('Open the reset link from your email first.'); setLoading(false); return }
      const e2 = await liveReset(c, pw, nav)
      if (e2) { toast.error(e2); setLoading(false) }
      return
    }
    await sleep(700)
    login(email)
    toast.success('Password updated', { description: 'You were signed out of every other device.' })
    nav('/home', { replace: true })
  }

  return (
    <AuthScreen>
      <AuthHead back="/forgot" title="Set a new password" sub="Choose something you haven’t used on BlackStreet before." />
      <div className="mt-5 space-y-4">
        <MInput label="New password" icon={Lock} password autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)}
          error={touched && !allOk && 'Meet every rule below.'} />
        <MInput label="Confirm password" icon={LockKeyhole} type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)}
          ok={match} error={touched && !match && 'Passwords don’t match.'} />
      </div>
      <div className="mt-5 rounded-[14px] border border-line bg-surface p-4">
        <p className="text-[13px] font-medium text-ink-2">Your password must include</p>
        <ul className="mt-2.5 space-y-2">
          {rules.map(([t, v]) => (
            <li key={t} className={cn('flex items-center gap-2.5 text-[13.5px] transition-colors', v ? 'text-ink-2' : 'text-ink-3')}>
              <m.span key={String(v)} initial={{ scale: 0.6 }} animate={{ scale: 1 }}>
                {v ? <CircleCheck className="size-4 text-green" /> : <Circle className="size-4 text-ink-3/60" />}
              </m.span>{t}
            </li>
          ))}
        </ul>
      </div>
      <MBottomAction>
        <button type="button" onClick={submit} disabled={loading} className={mBtn.gold}>
          {loading ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}Update password
        </button>
      </MBottomAction>
    </AuthScreen>
  )
}

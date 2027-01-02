import { useEffect, useState } from 'react'
import { m } from 'motion/react'
import { Fingerprint, LogOut, ScanFace } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Field } from '@/components/ui'
import { authApi, errMsg } from '@/lib/api'
import { LIVE } from '@/lib/env'
import { isCancel } from '@/lib/biometric'
import { useAppLock, unlockApp, bioName, useAppRelock, enableAppLock, disableAppLock, useReleaseBio, enableReleaseBio, disableReleaseBio, approveRelease } from '@/lib/appLock'
import { reauth, usesPassword } from '@/lib/adminLock'
import { useApp } from '@/store/app'

const BioIcon = ({ className }: { className?: string }) => (/iPhone|iPad|Android/.test(navigator.userAgent) ? <ScanFace className={className} /> : <Fingerprint className={className} />)

/** Full-screen lock over the whole app while Face ID unlock is on and the app is locked. */
export function AppLockGate() {
  useAppRelock()
  const locked = useAppLock((s) => !!s.credId && !s.unlocked)
  if (!LIVE || !locked) return null
  return <LockScreen />
}

function LockScreen() {
  const first = useApp((s) => s.user?.name?.split(' ')[0] ?? '')
  const [busy, setBusy] = useState(false)
  const [pwMode, setPwMode] = useState(false)
  const [pw, setPw] = useState('')
  const pass = usesPassword()

  const bio = async () => {
    setBusy(true)
    try { await unlockApp() } catch (e) { if (!isCancel(e)) toast.error('Couldn’t unlock', { description: errMsg(e) }) }
    setBusy(false)
  }
  const withPassword = async () => {
    setBusy(true)
    try { await reauth(pw); useAppLock.setState({ unlocked: true }) } catch (e) { toast.error('Couldn’t confirm it’s you', { description: errMsg(e) }) }
    setBusy(false)
  }
  // Safari only allows the Face ID prompt from a tap once the page has loaded, so try, and fall back to the button.
  useEffect(() => { void bio() }, []) // eslint-disable-line react-hooks/exhaustive-deps -- prompt once on open

  return (
    <div className="fixed inset-0 z-[300] grid place-items-center overflow-y-auto bg-bg px-6 py-10">
      <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[380px] text-center">
        <img src="/icon-192.png" alt="" className="mx-auto size-14 rounded-[16px]" />
        <h1 className="mt-5 font-display text-[24px] font-bold">BlackStreet is locked</h1>
        <p className="mt-1.5 text-sm text-ink-2">{first ? `Welcome back, ${first}. ` : ''}{pwMode ? (pass ? 'Enter your account password.' : 'Confirm it’s you with Google.') : `Use ${bioName()} to open the app.`}</p>

        {!pwMode ? (
          <>
            <button type="button" onClick={() => void bio()} disabled={busy} aria-label={`Unlock with ${bioName()}`}
              className="mx-auto mt-8 grid size-24 place-items-center rounded-full border border-gold/40 bg-gold/[0.08] text-gold transition active:scale-95 disabled:opacity-60">
              <BioIcon className="size-11" />
            </button>
            <Button className="mt-8" block loading={busy} onClick={() => void bio()}>Unlock with {bioName()}</Button>
            <button type="button" onClick={() => setPwMode(true)} className="mt-4 text-sm font-medium text-gold">{pass ? 'Use password instead' : 'Use Google sign-in instead'}</button>
          </>
        ) : (
          <>
            {pass && <div className="mt-6 text-left"><Field label="Account password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus onKeyDown={(e) => { if (e.key === 'Enter' && pw) void withPassword() }} /></div>}
            <Button className="mt-5" block loading={busy} disabled={pass && !pw} onClick={() => void withPassword()}>{pass ? 'Unlock' : 'Continue with Google'}</Button>
            <button type="button" onClick={() => setPwMode(false)} className="mt-4 text-sm font-medium text-gold">Use {bioName()} instead</button>
          </>
        )}

        <button type="button" onClick={() => void authApi.signOut()} className="mx-auto mt-10 flex items-center gap-1.5 text-sm text-ink-3"><LogOut className="size-4" />Sign out</button>
      </m.div>
    </div>
  )
}

/** State + handler for the "Face ID unlock" switch in Settings. */
export function useAppLockSwitch() {
  const on = useAppLock((s) => !!s.credId)
  const [busy, setBusy] = useState(false)
  const toggle = async (v: boolean) => {
    if (busy) return
    if (!v) { disableAppLock(); toast.success(`${bioName()} unlock turned off`); return }
    setBusy(true)
    try {
      await enableAppLock()
      toast.success(`${bioName()} unlock is on`, { description: 'BlackStreet will ask for it each time you open the app.' })
    } catch (e) { if (!isCancel(e)) toast.error('Couldn’t turn it on', { description: errMsg(e) }) }
    setBusy(false)
  }
  return { on, busy, toggle, name: bioName() }
}

/** State + handler for the "Biometric release approval" switch in Settings. */
export function useReleaseBioSwitch() {
  const on = useReleaseBio((s) => !!s.id)
  const [busy, setBusy] = useState(false)
  const toggle = async (v: boolean) => {
    if (busy) return
    setBusy(true)
    try {
      if (v) { await enableReleaseBio(); toast.success('Release approval is on', { description: `Escrow releases now need ${bioName()} on this device.` }) }
      else { await disableReleaseBio(); toast.success('Release approval turned off') }
    } catch (e) { if (!isCancel(e)) toast.error(v ? 'Couldn’t turn it on' : 'Couldn’t turn it off', { description: errMsg(e) }) }
    setBusy(false)
  }
  return { on, busy, toggle, name: bioName() }
}

/** Asks for face / fingerprint before a release. Returns false (with a toast) if it wasn't approved. */
export async function confirmRelease() {
  try { await approveRelease(); return true } catch (e) {
    toast.error('Release not approved', { description: isCancel(e) ? `${bioName()} was cancelled.` : errMsg(e) })
    return false
  }
}

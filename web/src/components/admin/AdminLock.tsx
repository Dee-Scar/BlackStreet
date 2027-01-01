import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Lock, LockKeyhole, ScanFace, Fingerprint, ShieldCheck, KeyRound, Trash2, ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Field, Modal, OtpInput } from '@/components/ui'
import { errMsg } from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  useAdminLock, loadLock, setAdminPin, unlockWithPin, unlockWithBio, enrollBio, removeBio, bioAvailable, bioName, localCredId,
  cooldownLeft, reauth, usesPassword, useAutoLock, lockNow,
} from '@/lib/adminLock'

const BioIcon = ({ className }: { className?: string }) => (/iPhone|iPad/.test(navigator.userAgent) ? <ScanFace className={className} /> : <Fingerprint className={className} />)

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[70dvh] place-items-center py-8">
      <m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card w-full max-w-[420px] p-7 text-center">{children}</m.div>
    </div>
  )
}
const Pad = ({ icon }: { icon: ReactNode }) => (
  <span className="relative mx-auto grid size-16 place-items-center rounded-[18px] border border-gold/50 bg-gold/10 text-gold">
    {icon}
    <span className="absolute inset-0 animate-ping rounded-[18px] border border-gold/30 [animation-duration:2.4s]" />
  </span>
)

/** Wraps the admin area: set-up on first visit, then PIN or Face ID / fingerprint to get in. */
export function AdminLockGate({ children }: { children: ReactNode }) {
  const { loaded, lock, unlocked } = useAdminLock()
  useEffect(() => { if (!loaded) void loadLock() }, [loaded])
  useAutoLock()
  if (!loaded) return <Shell><Pad icon={<Lock className="size-7" />} /><p className="mt-4 text-sm text-ink-3">Checking the admin lock…</p></Shell>
  if (!lock) return <SetupLock />
  if (!unlocked) return <LockScreen />
  return <>{children}</>
}

/* ───────── first-time set-up ───────── */
function SetupLock() {
  const [step, setStep] = useState<'pin' | 'again' | 'bio'>('pin')
  const [pin, setPin] = useState('')
  const [again, setAgain] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [bio, setBio] = useState(false)
  useEffect(() => { void bioAvailable().then(setBio) }, [])

  useEffect(() => { if (step === 'pin' && pin.length === 6) { setErr(''); setStep('again') } }, [pin, step])
  useEffect(() => {
    if (step !== 'again' || again.length !== 6) return
    if (again !== pin) { setErr('PINs don’t match. Try again.'); setAgain(''); setPin(''); setStep('pin'); return }
    void (async () => {
      setBusy(true)
      try { await setAdminPin(pin); toast.success('Admin PIN set'); if (bio) setStep('bio'); else useAdminLock.setState({ unlocked: true, lastActive: Date.now() }) }
      catch (e) { setErr(errMsg(e)); setPin(''); setAgain(''); setStep('pin') }
      setBusy(false)
    })()
  }, [again, pin, step, bio])

  const addBio = async () => {
    setBusy(true)
    try { await enrollBio(); toast.success(`${bioName()} turned on for admin`) } catch (e) { toast.error('Not turned on', { description: errMsg(e) }) }
    setBusy(false)
    useAdminLock.setState({ unlocked: true, lastActive: Date.now() })
  }

  return (
    <Shell>
      <Pad icon={step === 'bio' ? <BioIcon className="size-7" /> : <LockKeyhole className="size-7" />} />
      <AnimatePresence mode="wait">
        <m.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}>
          {step !== 'bio' ? (
            <>
              <h2 className="mt-5 font-display text-[22px] font-bold">{step === 'pin' ? 'Lock the admin area' : 'Confirm your admin PIN'}</h2>
              <p className="mt-1.5 text-sm text-ink-2">{step === 'pin' ? 'Choose a 6-digit PIN. You’ll need it (or your face or fingerprint) every time you open admin.' : 'Enter the same 6 digits again.'}</p>
              <div className="mt-6 flex justify-center"><OtpInput key={step} length={6} mask size={46} value={step === 'pin' ? pin : again} onChange={step === 'pin' ? setPin : setAgain} error={!!err} /></div>
              {err && <p className="mt-3 text-sm text-red">{err}</p>}
              {busy && <p className="mt-3 text-sm text-ink-3">Saving…</p>}
            </>
          ) : (
            <>
              <h2 className="mt-5 font-display text-[22px] font-bold">Unlock with {bioName()}?</h2>
              <p className="mt-1.5 text-sm text-ink-2">Open admin with your face or fingerprint on this device instead of typing the PIN. Your biometrics never leave the device.</p>
              <div className="mt-6 flex flex-col gap-2.5">
                <Button icon={ScanFace} loading={busy} onClick={addBio}>Turn on {bioName()}</Button>
                <Button variant="ghost" onClick={() => useAdminLock.setState({ unlocked: true, lastActive: Date.now() })}>Not now</Button>
              </div>
            </>
          )}
        </m.div>
      </AnimatePresence>
    </Shell>
  )
}

/* ───────── lock screen ───────── */
function LockScreen() {
  const lock = useAdminLock((s) => s.lock)!
  const [pin, setPin] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(cooldownLeft())
  const [forgot, setForgot] = useState(false)
  const hasBio = lock.creds.length > 0 && !!localCredId()

  const bio = async () => {
    try { await unlockWithBio() } catch (e) { const msg = errMsg(e); if (!/cancel|NotAllowed|timed out|not allowed/i.test(msg)) toast.error('Couldn’t unlock', { description: msg }) }
  }
  useEffect(() => { if (hasBio) void bio() }, []) // eslint-disable-line react-hooks/exhaustive-deps -- prompt once on open
  useEffect(() => { if (!wait) return; const t = setInterval(() => setWait(cooldownLeft()), 1000); return () => clearInterval(t) }, [wait])
  useEffect(() => {
    if (pin.length !== 6) return
    void (async () => {
      setBusy(true)
      const r = await unlockWithPin(pin)
      setBusy(false)
      if (!r.ok) { setPin(''); setWait(cooldownLeft()); setErr(r.left ? `Wrong PIN. ${r.left} tr${r.left === 1 ? 'y' : 'ies'} left.` : 'Too many wrong tries.') }
    })()
  }, [pin])

  if (forgot) return <ForgotPin onBack={() => setForgot(false)} />
  const mins = Math.ceil(wait / 60_000)
  return (
    <Shell>
      <Pad icon={<Lock className="size-7" />} />
      <h2 className="mt-5 font-display text-[22px] font-bold">Admin is locked</h2>
      <p className="mt-1.5 text-sm text-ink-2">{hasBio ? `Use ${bioName()} or your admin PIN.` : 'Enter your 6-digit admin PIN.'}</p>
      {wait ? (
        <p className="mt-6 rounded-[12px] border border-red/40 bg-red/[0.07] p-3 text-sm text-red">Too many wrong PINs. Try again in {mins} minute{mins === 1 ? '' : 's'}{hasBio ? `, or use ${bioName()}` : ''}.</p>
      ) : (
        <div className="mt-6 flex justify-center"><OtpInput length={6} mask size={46} value={pin} onChange={(v) => { setErr(''); setPin(v) }} error={!!err} /></div>
      )}
      {err && !wait && <p className="mt-3 text-sm text-red">{err}</p>}
      {busy && <p className="mt-3 text-sm text-ink-3">Checking…</p>}
      <div className="mt-6 flex flex-col gap-2">
        {hasBio && <Button variant="secondary" icon={ScanFace} onClick={() => void bio()}>Unlock with {bioName()}</Button>}
        <button type="button" onClick={() => setForgot(true)} className="text-sm font-medium text-gold">Forgot admin PIN?</button>
      </div>
    </Shell>
  )
}

/* ───────── forgot PIN ───────── */
function ForgotPin({ onBack }: { onBack: () => void }) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [ok, setOk] = useState(false)
  const [pin, setPin] = useState('')
  const pass = usesPassword()
  const prove = async () => {
    setBusy(true)
    try { await reauth(pw); setOk(true) } catch (e) { toast.error('Couldn’t confirm it’s you', { description: errMsg(e) }) }
    setBusy(false)
  }
  useEffect(() => {
    if (!ok || pin.length !== 6) return
    void (async () => {
      try { await setAdminPin(pin); toast.success('New admin PIN set'); useAdminLock.setState({ unlocked: true, lastActive: Date.now() }) } catch (e) { toast.error(errMsg(e)); setPin('') }
    })()
  }, [ok, pin])
  return (
    <Shell>
      <button type="button" onClick={onBack} className="mb-2 flex items-center gap-1.5 text-sm text-ink-3"><ArrowLeft className="size-4" />Back</button>
      <Pad icon={<KeyRound className="size-7" />} />
      {!ok ? (
        <>
          <h2 className="mt-5 font-display text-[22px] font-bold">Reset admin PIN</h2>
          <p className="mt-1.5 text-sm text-ink-2">{pass ? 'Confirm it’s you with your BlackStreet account password.' : 'Confirm it’s you by signing in with Google again.'}</p>
          {pass && <div className="mt-5 text-left"><Field label="Account password" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></div>}
          <Button className="mt-5" block loading={busy} disabled={pass && !pw} onClick={prove}>{pass ? 'Confirm' : 'Continue with Google'}</Button>
        </>
      ) : (
        <>
          <h2 className="mt-5 font-display text-[22px] font-bold">Choose a new admin PIN</h2>
          <p className="mt-1.5 text-sm text-ink-2">6 digits. Face and fingerprint unlock stay on.</p>
          <div className="mt-6 flex justify-center"><OtpInput length={6} mask size={46} value={pin} onChange={setPin} /></div>
        </>
      )}
    </Shell>
  )
}

/* ───────── settings (from the admin header) ───────── */
export function AdminLockSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lock = useAdminLock((s) => s.lock)
  const [bio, setBio] = useState(false)
  const [change, setChange] = useState(false)
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { void bioAvailable().then(setBio) }, [])
  useEffect(() => { if (!open) { setChange(false); setPin('') } }, [open])
  useEffect(() => {
    if (pin.length !== 6) return
    void setAdminPin(pin).then(() => { toast.success('Admin PIN changed'); setChange(false); setPin('') }).catch((e) => { toast.error(errMsg(e)); setPin('') })
  }, [pin])
  const here = localCredId()
  const add = async () => { setBusy(true); try { await enrollBio(); toast.success(`${bioName()} turned on`) } catch (e) { toast.error('Not turned on', { description: errMsg(e) }) } setBusy(false) }
  return (
    <Modal open={open} onClose={onClose} width={460}>
      <h3 className="flex items-center gap-2 font-display text-lg font-bold"><ShieldCheck className="size-5 text-gold" />Admin lock</h3>
      <p className="mt-1 text-sm text-ink-2">Admin locks after 5 minutes without activity, or a minute after you switch away.</p>
      <div className="mt-5 divide-y divide-line rounded-[12px] border border-line">
        <div className="flex items-center gap-3 p-4">
          <KeyRound className="size-5 text-ink-2" />
          <div className="flex-1"><p className="text-sm font-semibold">Admin PIN</p><p className="text-xs text-ink-3">6 digits · changed {lock ? new Date(lock.updatedAt).toLocaleDateString() : '—'}</p></div>
          <Button size="sm" variant="secondary" onClick={() => setChange((v) => !v)}>{change ? 'Cancel' : 'Change'}</Button>
        </div>
        {change && <div className="flex flex-col items-center gap-2 p-4"><p className="text-xs text-ink-3">Enter a new 6-digit PIN</p><OtpInput length={6} mask size={42} value={pin} onChange={setPin} /></div>}
        <div className="p-4">
          <div className="flex items-center gap-3">
            <BioIcon className="size-5 text-ink-2" />
            <div className="flex-1"><p className="text-sm font-semibold">Face ID / fingerprint</p><p className="text-xs text-ink-3">{bio ? `${bioName()} on this device` : 'Not available in this browser'}</p></div>
            {bio && !here && <Button size="sm" icon={ScanFace} loading={busy} onClick={add}>Turn on</Button>}
          </div>
          {!!lock?.creds.length && (
            <ul className="mt-3 space-y-1.5">
              {lock.creds.map((c) => (
                <li key={c.id} className={cn('flex items-center gap-2 rounded-[10px] bg-surface-2 px-3 py-2 text-xs')}>
                  <span className="flex-1"><span className="font-medium text-ink">{c.device}</span>{c.id === here && <span className="ml-1.5 text-green">· this device</span>}<span className="block text-ink-3">Added {new Date(c.addedAt).toLocaleDateString()}</span></span>
                  <button type="button" aria-label="Remove" onClick={() => void removeBio(c.id).then(() => toast('Removed')).catch((e) => toast.error(errMsg(e)))} className="text-ink-3 hover:text-red"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-5 flex justify-between gap-2.5">
        <Button variant="outline" icon={Lock} onClick={() => { onClose(); lockNow() }}>Lock now</Button>
        <Button variant="secondary" onClick={onClose}>Done</Button>
      </div>
    </Modal>
  )
}

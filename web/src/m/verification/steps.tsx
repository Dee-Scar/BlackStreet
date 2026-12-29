import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  ArrowRight, Building2, Calendar, Camera, Car, Check, ChevronDown, CircleCheck, CircleHelp, Globe, Hourglass, IdCard, LifeBuoy, Lock, Mail, MapPin, ScanFace,
  BookUser, TrendingUp, UserRound, X, Loader, Circle, RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { cn, fmtTime } from '@/lib/utils'
import { OfferProgress } from '@/m/p2p/CreateOffer'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'
import { LIVE } from '@/lib/env'
import { uploadKycDoc, captureFrame, submitKycLive } from '@/lib/kycLive'

const KEY = 'bs-kyc'
const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, string> } catch { return {} } }
const save = (p: Record<string, string>) => sessionStorage.setItem(KEY, JSON.stringify({ ...load(), ...p }))

/* ── M27.1 · Choose level ─────────────────────────────────── */
export function ChooseLevel() {
  useTitle('Verification')
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const [help, setHelp] = useState(false)
  const tiers = [
    { t: 1, I: Mail, name: 'Basic', sub: 'Email and phone', limit: '₦200,000 daily' },
    { t: 2, I: IdCard, name: 'Verified', sub: 'Government ID + selfie', limit: '₦5,000,000 daily' },
    { t: 3, I: Building2, name: 'Pro', sub: 'Proof of address + source of funds', limit: 'Unlimited' },
  ]
  const next = Math.min(3, user.tier + 1)
  const go = () => (user.kyc === 'review' ? nav('/verification/review') : next === 2 ? nav('/verification/details') : toast('Tier 3 opens soon', { description: 'Our team will contact verified Tier 2 merchants first.' }))
  return (
    <div>
      <MHeader back title="Verification" right={<MIconBtn icon={CircleHelp} label="Help" className="border-0 bg-transparent" onClick={() => setHelp(true)} />} />
      <h2 className="font-display text-[24px] font-bold tracking-[-0.01em]">Unlock higher limits</h2>
      <p className="mt-1.5 text-sm text-ink-2">Verify once — your tier applies to escrow, P2P and withdrawals.</p>
      <div className="mt-4 space-y-2.5">
        {tiers.map((x) => {
          const done = x.t <= user.tier
          const target = x.t === next && !done
          const locked = x.t > next
          return (
            <div key={x.t} className={cn('rounded-[16px] border bg-surface px-4', target ? 'border-gold/70 bg-gold/[0.04]' : 'border-line', locked && 'opacity-60')}>
              <div className="flex items-center gap-3 py-3.5">
                <span className={cn('grid size-10 place-items-center rounded-[10px]', target ? 'bg-gold/15 text-gold' : done ? 'bg-surface-3 text-gold' : 'bg-surface-3 text-ink-3')}><x.I className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Tier {x.t} · {x.name}</span><span className="block truncate text-xs text-ink-3">{x.sub}</span></span>
                {done ? <span className="flex items-center gap-1 rounded-full bg-green/15 px-2.5 py-1 text-xs font-semibold text-green"><CircleCheck className="size-3.5" />Done</span>
                  : x.t === 2 && user.kyc === 'review' ? <span className="rounded-full bg-amber/15 px-2.5 py-1 text-xs font-semibold text-amber">In review</span>
                  : locked ? <Lock className="size-4 text-ink-3" /> : null}
              </div>
              <div className="flex justify-between border-t border-line py-3 text-[13px]"><span className="text-ink-3">Daily limit</span><span className={cn('font-semibold', target && 'text-gold')}>{x.limit}</span></div>
            </div>
          )
        })}
      </div>
      <MBottomAction>
        <button type="button" className={mBtn.gold} disabled={user.tier >= 3} onClick={go}><ArrowRight className="size-[18px]" />{user.kyc === 'review' ? 'View review status' : user.tier >= 3 ? 'Fully verified' : `Verify Tier ${next}`}</button>
      </MBottomAction>
      <MSheet open={help} onClose={() => setHelp(false)} title="Why verify?">
        <p className="text-sm leading-relaxed text-ink-2">Escrow partners and Nigerian regulations require identity checks before larger trades. Your documents are encrypted and only reviewed by our compliance team — never shared with counterparties.</p>
      </MSheet>
    </div>
  )
}

/* ── M27.2 · Personal details ─────────────────────────────── */
const COUNTRIES = ['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom']
export function PersonalDetails() {
  useTitle('Personal details')
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const saved = load()
  const [f, setF] = useState({ first: saved.first ?? user.name.split(' ')[0] ?? '', last: saved.last ?? user.name.split(' ').slice(1).join(' '), dob: saved.dob ?? '1994-03-14', country: saved.country ?? 'Nigeria', address: saved.address ?? '' })
  const [pick, setPick] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const age = (Date.now() - new Date(f.dob).getTime()) / (365.25 * 864e5)
  const err = !f.first.trim() || !f.last.trim() ? 'Enter your legal name' : !(age >= 18) ? 'You must be 18 or older' : f.address.trim().length < 8 ? 'Enter your residential address' : ''
  const field = 'flex h-[52px] items-center gap-3 rounded-[14px] border border-line bg-surface px-4 focus-within:border-gold/60'
  return (
    <div>
      <MHeader back="/verification" title="Personal details" />
      <OfferProgress step={0} total={4} label="Personal details" />
      <p className="text-sm text-ink-2">Use your details exactly as they appear on your government ID.</p>
      <div className="mt-4 space-y-3.5">
        <label className="block"><span className="mb-1.5 block text-[13px] text-ink-2">Legal first name</span><span className={field}><input value={f.first} onChange={set('first')} autoComplete="given-name" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" /></span></label>
        <label className="block"><span className="mb-1.5 block text-[13px] text-ink-2">Legal last name</span><span className={field}><input value={f.last} onChange={set('last')} autoComplete="family-name" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" /></span></label>
        <label className="block"><span className="mb-1.5 block text-[13px] text-ink-2">Date of birth</span><span className={field}><Calendar className="size-[18px] text-ink-3" /><input type="date" value={f.dob} onChange={set('dob')} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none [color-scheme:dark]" /></span></label>
        <div><span className="mb-1.5 block text-[13px] text-ink-2">Country of residence</span><button type="button" onClick={() => setPick(true)} className={cn(field, 'w-full text-left')}><Globe className="size-[18px] text-ink-3" /><span className="flex-1 text-[15px]">{f.country}</span><ChevronDown className="size-4 text-ink-3" /></button></div>
        <label className="block"><span className="mb-1.5 block text-[13px] text-ink-2">Residential address</span><span className={field}><MapPin className="size-[18px] text-ink-3" /><input value={f.address} onChange={set('address')} autoComplete="street-address" placeholder="12 Bourdillon Road, Ikoyi, Lagos" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" /></span></label>
      </div>
      {err && (f.address || !f.first) && <p className="mt-3 text-xs text-red">{err}</p>}
      <MBottomAction><button type="button" disabled={!!err} className={mBtn.gold} onClick={() => { save(f); nav('/verification/id') }}><ArrowRight className="size-[18px]" />Continue</button></MBottomAction>
      <MSheet open={pick} onClose={() => setPick(false)} title="Country of residence">
        {COUNTRIES.map((c) => <button key={c} type="button" onClick={() => { setF((x) => ({ ...x, country: c })); setPick(false) }} className="flex w-full items-center justify-between rounded-[12px] px-2 py-3.5 text-[15px] font-medium active:bg-surface-2">{c}{f.country === c && <Check className="size-4 text-gold" />}</button>)}
      </MSheet>
    </div>
  )
}

/* ── M27.3 · Identity document ────────────────────────────── */
const DOCS = [{ k: 'nin', I: IdCard, t: 'NIN slip', s: 'National Identity Number' }, { k: 'passport', I: BookUser, t: 'International passport', s: 'Photo page only' }, { k: 'dl', I: Car, t: "Driver's licence", s: 'Front and back' }]
const DOCS_LIVE = [DOCS[0]!, { k: 'bvn', I: Building2, t: 'BVN', s: 'Bank Verification Number · no photo needed' }, DOCS[1]!, DOCS[2]!]
export function IdDocument() {
  useTitle('Identity document')
  const nav = useNavigate()
  const [doc, setDoc] = useState(load().doc ?? 'nin')
  const [file, setFile] = useState<{ name: string; url: string; raw?: File } | null>(null)
  const [progress, setProgress] = useState(0)
  const [idNumber, setIdNumber] = useState(load().idNumber ?? '')
  const [uploading, setUploading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const list = LIVE ? DOCS_LIVE : DOCS
  const d = list.find((x) => x.k === doc) ?? list[0]!
  const needNum = LIVE && (doc === 'nin' || doc === 'bvn')
  const needPhoto = !LIVE || doc === 'passport' || doc === 'dl'
  const blocked = (needPhoto && (!file || progress < 100)) || (needNum && !/^\d{11}$/.test(idNumber)) || uploading
  const next = async () => {
    if (LIVE && file?.raw) {
      setUploading(true)
      try { save({ docPath: await uploadKycDoc(file.raw) }) } catch (e) { setUploading(false); toast.error('Upload failed', { description: String((e as Error).message ?? e) }); return }
      setUploading(false)
    }
    save({ doc, idNumber: needNum ? idNumber : '' })
    nav('/verification/liveness')
  }
  useEffect(() => {
    if (!file) return
    setProgress(0)
    const t = setInterval(() => setProgress((p) => { if (p >= 100) { clearInterval(t); return 100 } return p + 12 }), 120)
    return () => clearInterval(t)
  }, [file])
  return (
    <div>
      <MHeader back="/verification/details" title="Identity document" />
      <OfferProgress step={1} total={4} label="Identity document" />
      <p className="mb-2 text-[13px] text-ink-2">Document type</p>
      <div className="space-y-2.5" role="radiogroup">
        {list.map((x) => {
          const on = doc === x.k
          return (
            <button key={x.k} type="button" role="radio" aria-checked={on} onClick={() => { setDoc(x.k); setFile(null) }} className={cn('flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left', on ? 'border-gold/70 bg-gold/[0.05]' : 'border-line bg-surface')}>
              <x.I className={cn('size-[18px]', on ? 'text-gold' : 'text-ink-3')} />
              <span className="flex-1"><span className="block text-[15px] font-semibold">{x.t}</span><span className="block text-xs text-ink-3">{x.s}</span></span>
              <span className={cn('grid size-5 place-items-center rounded-full border-2', on ? 'border-gold' : 'border-line-strong')}>{on && <span className="size-2.5 rounded-full bg-gold" />}</span>
            </button>
          )
        })}
      </div>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const fl = e.target.files?.[0]; if (fl) setFile({ name: fl.name, url: URL.createObjectURL(fl), raw: fl }); e.target.value = '' }} />
      {needNum && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[13px] text-ink-2">{doc === 'bvn' ? 'BVN' : 'NIN'} (11 digits)</span>
          <span className="flex h-[52px] items-center gap-3 rounded-[14px] border border-line bg-surface px-4 focus-within:border-gold/60">
            <Lock className="size-[18px] text-ink-3" />
            <input inputMode="numeric" maxLength={11} value={idNumber} onChange={(e) => setIdNumber(e.target.value.replace(/\D/g, '').slice(0, 11))} placeholder="00000000000" className="min-w-0 flex-1 bg-transparent font-mono text-[16px] tracking-wider outline-none placeholder:text-ink-3/50" />
          </span>
          <span className="mt-1.5 block text-xs text-ink-3">Checked with the national database. We only keep the last 4 digits.{doc === 'bvn' ? ' Dial *565*0# to get your BVN.' : ''}</span>
        </label>
      )}
      {doc !== 'bvn' && <button type="button" onClick={() => input.current?.click()} className={cn('mt-4 flex h-[150px] w-full flex-col items-center justify-center overflow-hidden rounded-[18px] border-2 border-dashed text-center', file ? 'border-green/50' : 'border-line-strong bg-surface')}>
        {file ? (
          <span className="relative size-full">
            <img src={file.url} alt="" className="size-full object-cover opacity-60" />
            <span className="absolute inset-x-4 bottom-3 rounded-full bg-bg/80 p-2 backdrop-blur">
              <span className="flex justify-between text-xs"><span className="truncate">{file.name}</span><span className={progress >= 100 ? 'text-green' : 'text-ink-3'}>{progress >= 100 ? 'Uploaded' : `${progress}%`}</span></span>
              <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-surface-3"><m.span className="block h-full bg-green" animate={{ width: `${progress}%` }} /></span>
            </span>
          </span>
        ) : (<><Camera className="size-6 text-gold" /><span className="mt-2.5 text-[15px] font-semibold">Scan your {d.t}</span><span className="mt-1 text-xs text-ink-3">{needPhoto ? 'JPG or PNG · max 8 MB' : 'Optional · speeds up manual review'}</span></>)}
      </button>}
      {file && progress >= 100 && <button type="button" onClick={() => input.current?.click()} className="mt-2 flex w-full items-center justify-center gap-1.5 text-[13px] font-medium text-gold"><RotateCcw className="size-3.5" />Retake photo</button>}
      <MBottomAction><button type="button" disabled={blocked} className={mBtn.gold} onClick={() => void next()}>{uploading ? <Loader className="size-[18px] animate-spin" /> : <ArrowRight className="size-[18px]" />}{uploading ? 'Uploading…' : 'Continue'}</button></MBottomAction>
    </div>
  )
}

/* ── M27.4 · Liveness ─────────────────────────────────────── */
const PROMPTS = ['Look straight at the camera', 'Slowly turn your head to the left', 'Slowly turn your head to the right']
export function Liveness() {
  useTitle('Liveness check')
  const nav = useNavigate()
  const submitKyc = useApp((s) => s.submitKyc)
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [cam, setCam] = useState<'idle' | 'ready' | 'denied'>('idle')
  const [phase, setPhase] = useState<'wait' | 'run' | 'done'>('wait')
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let cancelled = false
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user', width: 480 } })
      .then((s) => { if (cancelled) { s.getTracks().forEach((t) => t.stop()); return } stream.current = s; if (video.current) video.current.srcObject = s; setCam('ready') })
      .catch(() => setCam('denied'))
    return () => { cancelled = true; stream.current?.getTracks().forEach((t) => t.stop()) }
  }, [])
  const start = () => {
    setPhase('run'); setStep(0)
    PROMPTS.forEach((_, i) => setTimeout(() => setStep(i), i * 1800))
    setTimeout(() => setPhase('done'), PROMPTS.length * 1800 + 400)
  }
  const submit = async () => {
    if (LIVE) {
      setBusy(true)
      const selfie = captureFrame(video.current)
      const r = await submitKycLive(selfie)
      stream.current?.getTracks().forEach((t) => t.stop())
      setBusy(false)
      if (r.status === 'approved') { toast.success('Verification approved', { description: 'Tier 2 is active.' }); nav('/verification/approved') }
      else if (r.status === 'review') nav('/verification/review')
      else { toast.error('Verification unsuccessful', { description: r.reason }); nav('/verification/details') }
      return
    }
    stream.current?.getTracks().forEach((t) => t.stop()); submitKyc(); sessionStorage.setItem('bs-kyc-t', String(Date.now())); nav('/verification/review')
  }
  const pct = phase === 'done' ? 100 : phase === 'run' ? ((step + 1) / PROMPTS.length) * 100 : 0
  return (
    <div>
      <MHeader back="/verification/id" title="Liveness check" />
      <OfferProgress step={2} total={4} label="Liveness check" />
      <div className="relative grid h-[290px] place-items-center overflow-hidden rounded-[20px] border border-line bg-surface">
        {cam === 'ready' && <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover opacity-70" />}
        {cam !== 'ready' && <video ref={video} hidden />}
        <svg viewBox="0 0 200 260" className="relative z-10 h-[250px]">
          <ellipse cx="100" cy="130" rx="96" ry="124" fill="none" stroke="var(--color-line-strong)" strokeWidth="3" />
          <m.ellipse cx="100" cy="130" rx="96" ry="124" fill="none" stroke={phase === 'done' ? 'var(--color-green)' : 'var(--color-gold)'} strokeWidth="3.5" strokeLinecap="round" pathLength={100}
            initial={false} animate={{ strokeDasharray: `${phase === 'wait' ? 100 : pct} 100` }} transition={{ duration: 1.2 }} />
        </svg>
        {cam !== 'ready' && <UserRound className="absolute z-0 size-16 text-ink-3/50" />}
        {phase === 'done' && <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute z-20 grid size-14 place-items-center rounded-full bg-green text-on-gold"><Check className="size-7" strokeWidth={3} /></m.span>}
      </div>
      <AnimatePresence mode="wait">
        <m.p key={phase + step} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('mt-4 flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold', phase === 'done' ? 'bg-green/10 text-green' : 'bg-gold/10 text-gold')}>
          <ScanFace className="size-4" />{phase === 'done' ? 'Liveness confirmed' : phase === 'run' ? PROMPTS[step] : cam === 'denied' ? (LIVE ? 'Allow camera access in your browser to continue' : 'Camera blocked — simulated scan will run') : 'Position your face inside the oval'}
        </m.p>
      </AnimatePresence>
      <ul className="mt-4 space-y-2 text-[13px] text-ink-3">{['Find even lighting, no backlight', 'Remove glasses, hats and masks', 'Hold still until the ring completes'].map((t) => <li key={t} className="flex items-center gap-2.5"><Check className="size-4" />{t}</li>)}</ul>
      <MBottomAction>
        {phase === 'done'
          ? <button type="button" disabled={busy} className={mBtn.gold} onClick={() => void submit()}>{busy ? <Loader className="size-[18px] animate-spin" /> : <CircleCheck className="size-[18px]" />}{busy ? 'Verifying…' : 'Submit for review'}</button>
          : <button type="button" disabled={phase === 'run' || (LIVE && cam !== 'ready')} className={mBtn.gold} onClick={start}><Camera className="size-[18px]" />{phase === 'run' ? 'Scanning…' : 'Start face scan'}</button>}
      </MBottomAction>
    </div>
  )
}

/* ── M27.5 · Under review ─────────────────────────────────── */
const CHECKS = ['Details submitted', 'Document scan passed', 'Manual review', 'Decision issued']
export function UnderReview() {
  useTitle('Verification')
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const approve = useApp((s) => s.approveKyc)
  const [t0] = useState(() => Number(sessionStorage.getItem('bs-kyc-t') ?? (sessionStorage.setItem('bs-kyc-t', String(Date.now())), Date.now())))
  const [done, setDone] = useState(user.kyc === 'approved' ? 4 : 0)
  useEffect(() => {
    if (user.kyc === 'approved') { setDone(4); if (LIVE) setTimeout(() => nav('/verification/approved'), 900); return }
    if (LIVE) { setDone(2); return }
    const timers = [1200, 2600, 4000, 8500].map((ms, i) => setTimeout(() => setDone(i + 1), Math.max(300, ms - (Date.now() - t0))))
    return () => timers.forEach(clearTimeout)
  }, [t0, user.kyc])
  useEffect(() => {
    if (!LIVE && done === 4 && user.kyc !== 'approved') { approve(); toast.success('Verification approved', { description: 'Tier 2 is active.' }); setTimeout(() => nav('/verification/approved'), 1200) }
  }, [done]) // eslint-disable-line
  return (
    <div>
      <MHeader back="/home" title="Verification" />
      <div className="mt-2"><MStatusGlyph tone="gold"><Hourglass className="size-9" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[22px] font-bold tracking-[-0.01em]">We're reviewing your documents</h2>
      <p className="mx-auto mt-2 max-w-[330px] text-center text-sm leading-relaxed text-ink-2">Most checks finish within 30 minutes. We'll notify you the moment it's done.</p>
      <ol className="mt-5 rounded-[16px] border border-line bg-surface px-4">
        {CHECKS.map((c, i) => {
          const st = i < done ? 'done' : i === done ? 'active' : 'todo'
          return (
            <li key={c} className={cn('flex items-center gap-3 py-3', i > 0 && 'border-t border-line')}>
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', st === 'done' ? 'bg-green/15 text-green' : st === 'active' ? 'bg-gold/15 text-gold' : 'bg-surface-3 text-ink-3')}>
                {st === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : st === 'active' ? <Loader className="size-3.5 animate-[spin_3s_linear_infinite]" /> : <Circle className="size-3" />}
              </span>
              <span><span className={cn('block text-[14px] font-medium', st === 'todo' && 'text-ink-3')}>{c}</span><span className="block text-xs text-ink-3">{st === 'done' ? `Today, ${fmtTime(t0 + i * 60_000)}` : st === 'active' ? 'In progress' : 'Pending'}</span></span>
            </li>
          )
        })}
      </ol>
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" className={mBtn.gold} onClick={() => nav('/home')}><ArrowRight className="size-[18px]" />Continue to app</button>
          <button type="button" className={mBtn.ghost} onClick={() => nav('/messages?t=support')}><LifeBuoy className="size-[18px]" />Contact support</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />
    </div>
  )
}

/* ── M27.6 · Approved ─────────────────────────────────────── */
export function Approved() {
  useTitle('Verified')
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const approve = useApp((s) => s.approveKyc)
  useEffect(() => { if (LIVE) { if (user.kyc !== 'approved') nav('/verification', { replace: true }); return } if (user.kyc !== 'approved') approve(); sessionStorage.removeItem('bs-kyc-t') }, []) // eslint-disable-line
  return (
    <div>
      <div className="flex justify-end pt-[max(14px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav('/home')} /></div>
      <div className="mt-10"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
      <h2 className="mt-7 text-center font-display text-[24px] font-bold">You're Tier 2 verified</h2>
      <p className="mx-auto mt-2 max-w-[320px] text-center text-sm text-ink-2">Higher limits are live on your account right now.</p>
      <MDetails className="mt-6" rows={[['Daily P2P limit', '₦5,000,000', 'text-green'], ['Withdrawal limit', '₦2,000,000', 'text-green'], ['Escrow cap per order', '₦4,200,000', 'text-green']]} />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" className={mBtn.gold} onClick={() => nav('/p2p')}><ArrowRight className="size-[18px]" />Start trading</button>
          <button type="button" className={mBtn.ghost} onClick={() => nav('/verification')}><TrendingUp className="size-[18px]" />Upgrade to Tier 3</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />
    </div>
  )
}

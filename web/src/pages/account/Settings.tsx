import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  User, ShieldCheck, Bell, CreditCard, Gauge, Palette, FileText, KeyRound, Smartphone, LifeBuoy, Monitor, Lock, ListChecks, AlertTriangle, Hourglass,
  Mail, MessageSquare, Moon, Globe, Trash2, Plus, Landmark, Wallet, Bitcoin, Download, Check, Eye, Sun, Laptop, ShieldAlert, LogOut, Star, ScanFace,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Badge, Button, CopyBtn, Field, IconBox, Modal, Notice, OtpInput, Panel, Select, Toggle, Verified, type Tone } from '@/components/ui'
import { NumberTicker, Page, Reveal } from '@/components/fx'
import { cn, downloadText, fmtDate, ngn, sleep } from '@/lib/utils'
import type { LucideIcon } from 'lucide-react'
import { LIVE } from '@/lib/env'
import { LiveAddBank } from '@/components/live/AddBank'
import { PinSetup } from '@/components/live/PinSetup'
import { TwoFactorSetup, disableTwoFactor } from '@/components/live/TwoFactorSetup'
import { useAppLockSwitch, useReleaseBioSwitch } from '@/components/live/AppLock'
import { PayoutCodeSheet, usePayoutSwitch } from '@/components/live/PayoutCode'

const TABS = [
  { id: 'account', label: 'Account', icon: User, sub: 'Personal info, region and closure' },
  { id: 'security', label: 'Security', icon: ShieldCheck, sub: 'Sign-in and transaction protection' },
  { id: 'notifications', label: 'Notifications', icon: Bell, sub: 'Channels, alerts and quiet hours' },
  { id: 'payments', label: 'Payment methods', icon: CreditCard, sub: 'Banks, wallets and payout defaults' },
  { id: 'limits', label: 'Limits & tiers', icon: Gauge, sub: 'What you can move each day' },
  { id: 'appearance', label: 'Appearance', icon: Palette, sub: 'Theme, accent and display' },
  { id: 'documents', label: 'Documents', icon: FileText, sub: 'Verification, statements and data' },
] as const
type TabId = (typeof TABS)[number]['id']

export default function Settings() {
  const { tab = 'security' } = useParams()
  const nav = useNavigate()
  const cur = TABS.find((t) => t.id === tab)
  useEffect(() => { if (!cur) nav('/settings/security', { replace: true }) }, [cur, nav])
  useTitle('Settings', cur?.sub)
  if (!cur) return null
  const id = cur.id as TabId

  return (
    <Page>
      <div className="grid grid-cols-[minmax(0,1fr)_260px] gap-6">
        <AnimatePresence mode="wait">
          <m.div key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
            {id === 'account' && <AccountTab />}
            {id === 'security' && <SecurityTab />}
            {id === 'notifications' && <NotificationsTab />}
            {id === 'payments' && <PaymentsTab />}
            {id === 'limits' && <LimitsTab />}
            {id === 'appearance' && <AppearanceTab />}
            {id === 'documents' && <DocumentsTab />}
          </m.div>
        </AnimatePresence>

        <aside className="sticky top-24 self-start">
          <nav className="card p-2">
            {TABS.map((t) => (
              <NavLink key={t.id} to={`/settings/${t.id}`} className={({ isActive }) => cn('relative flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-sm font-medium transition-colors', isActive ? 'text-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink')}>
                {({ isActive }) => (
                  <>
                    {isActive && <m.span layoutId="settings-nav" className="absolute inset-0 rounded-[10px] bg-surface-3 ring-1 ring-line-strong" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                    <t.icon className={cn('relative size-4', isActive && 'text-gold')} />
                    <span className="relative">{t.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="card mt-4 p-4 text-[13px] text-ink-2">
            <div className="flex items-center gap-2 font-medium text-ink"><LifeBuoy className="size-4 text-gold" />Need help?</div>
            <p className="mt-1.5">Our support team replies in under 5 minutes, 24/7.</p>
            <Button variant="link" className="mt-1 px-0" to="/messages?t=support">Contact support</Button>
          </div>
        </aside>
      </div>
    </Page>
  )
}

/* ----------------------------- shared bits ----------------------------- */

function SRow({ icon, tone = 'neutral', title, sub, right, className }: { icon?: LucideIcon; tone?: Tone; title: ReactNode; sub?: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-4 border-t border-line px-6 py-4 first:border-t-0', className)}>
      {icon && <IconBox icon={icon} tone={tone} size={38} />}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-sm font-medium">{title}</div>
        {sub && <div className="mt-0.5 text-[13px] text-ink-2">{sub}</div>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-3">{right}</div>}
    </div>
  )
}

function Head({ title, sub, action }: { title: string; sub: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-ink-2">{sub}</p>
      </div>
      {action}
    </div>
  )
}

function PinModal({ open, onClose, onOk, title = 'Confirm with your PIN' }: { open: boolean; onClose: () => void; onOk: () => void; title?: string }) {
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setPin('') }, [open])
  return (
    <Modal open={open} onClose={onClose} width={420}>
      <div className="text-center">
        <IconBox icon={Lock} size={48} className="mx-auto" />
        <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
        <p className="mt-1 text-sm text-ink-2">Enter your 4-digit transaction PIN.</p>
        <div className="mt-5 flex justify-center"><OtpInput length={4} value={pin} onChange={setPin} mask autoFocus /></div>
        <div className="mt-6 flex gap-2.5">
          <Button variant="ghost" block onClick={onClose}>Cancel</Button>
          <Button block disabled={pin.length < 4} loading={busy} onClick={async () => { setBusy(true); await sleep(700); setBusy(false); onOk(); onClose() }}>Confirm</Button>
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------- Security ------------------------------- */

const sessions = [
  { id: 's1', device: 'Chrome on Windows', where: 'Lagos, NG', when: 'Active now', current: true, icon: Monitor },
  { id: 's2', device: 'BlackStreet for iPhone', where: 'Lagos, NG', when: '2 hours ago', icon: Smartphone },
  { id: 's3', device: 'Safari on macOS', where: 'Abuja, NG', when: '3 days ago', icon: Laptop },
]

function SecurityTab() {
  const user = useApp((s) => s.user)
  const setUser = useApp((s) => s.setUser)
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const [pw, setPw] = useState(false)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [sess, setSess] = useState(LIVE ? [{ ...sessions[0]!, device: 'This browser', where: 'Signed in now' , when: 'Active now' }] : sessions)
  const [showSess, setShowSess] = useState(false)
  const [pinOpen, setPinOpen] = useState(false)
  const [tfa, setTfa] = useState(false)
  const bio = useAppLockSwitch()
  const rel = useReleaseBioSwitch()
  const wd = usePayoutSwitch()
  const [pending, setPending] = useState<null | (() => void)>(null)

  const whitelist = !!prefs.sec_whitelist
  const bigConfirm = prefs.sec_large !== false
  const hold = prefs.sec_hold !== false
  const score = 40 + (user.twoFA ? 20 : 0) + (user.pinSet ? 15 : 0) + (codes || LIVE ? 10 : 0) + (whitelist ? 10 : 0) + (bigConfirm ? 5 : 0)
  const guard = (fn: () => void) => () => (user.pinSet ? setPending(() => fn) : fn())

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Security" sub="Protect sign-in and every naira that leaves your wallet." />
        <Reveal>
          <Panel title="Sign-in security" bodyClass="p-0">
            <SRow icon={KeyRound} title="Password" sub={LIVE ? 'Used to sign in with your email' : 'Last changed 94 days ago'} right={<>{!LIVE && <Badge tone="amber">Change soon</Badge>}<Button size="sm" variant="secondary" onClick={() => setPw(true)}>Change</Button></>} />
            <SRow icon={Smartphone} tone={user.twoFA ? 'green' : 'amber'} title="Two-factor authentication" sub="Authenticator app · required for withdrawals" right={<><Badge tone={user.twoFA ? 'green' : 'red'}>{user.twoFA ? 'On' : 'Off'}</Badge><Toggle on={user.twoFA} onChange={(v) => { if (LIVE) { if (v) setTfa(true); else void disableTwoFactor(); return } setUser({ twoFA: v }); toast[v ? 'success' : 'warning'](v ? '2FA turned on' : '2FA turned off — your account is less secure') }} label="2FA" /></>} />
            {LIVE && <SRow icon={ScanFace} tone={bio.on ? 'green' : 'neutral'} title={bio.name + ' unlock'} sub={bio.on ? 'Asked each time you open BlackStreet on this device' : 'Lock BlackStreet on this device with ' + bio.name} right={<><Badge tone={bio.on ? 'green' : 'neutral'}>{bio.busy ? 'Setting up…' : bio.on ? 'On' : 'Off'}</Badge><Toggle on={bio.on} onChange={(v) => void bio.toggle(v)} label={bio.name + ' unlock'} /></>} />}
            {!LIVE && <SRow icon={ListChecks} tone={codes ? 'green' : 'red'} title="Backup codes" sub="Use these if you lose your phone" right={<><Badge tone={codes ? 'green' : 'red'}>{codes ? 'Saved' : 'Missing'}</Badge><Button size="sm" variant="secondary" onClick={() => setCodes(Array.from({ length: 8 }, () => Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase()))}>{codes ? 'Regenerate' : 'Generate'}</Button></>} />}
            {!LIVE && <SRow icon={Monitor} title="Active sessions" sub={`${sess.length} device${sess.length === 1 ? '' : 's'} signed in`} right={<Button size="sm" variant="secondary" onClick={() => setShowSess(true)}>Manage</Button>} />}
          </Panel>
        </Reveal>

        <Reveal delay={0.05}>
          <Panel title="Transaction security" bodyClass="p-0">
            <SRow icon={Lock} tone={user.pinSet ? 'green' : 'amber'} title="Transaction PIN" sub="Required to release escrow, withdraw and transfer" right={<><Badge tone={user.pinSet ? 'green' : 'amber'}>{user.pinSet ? 'Set' : 'Not set'}</Badge><Button size="sm" variant="secondary" onClick={() => setPinOpen(true)}>{user.pinSet ? 'Change' : 'Set PIN'}</Button></>} />
            {LIVE && <SRow icon={KeyRound} tone={wd.on ? 'green' : 'neutral'} title="Withdrawal passcode" sub="A 6-digit code asked on every withdrawal, on top of your PIN" right={<><Badge tone={wd.on ? 'green' : 'neutral'}>{wd.on ? 'On' : 'Off'}</Badge>{wd.on && <Button size="sm" variant="secondary" onClick={() => wd.open('change')}>Change</Button>}<Toggle on={wd.on} onChange={wd.toggle} label="Withdrawal passcode" /></>} />}
            {LIVE && <SRow icon={Eye} tone={rel.on ? 'green' : 'neutral'} title="Biometric release approval" sub={rel.name + ' before escrow is released from this device'} right={<><Badge tone={rel.on ? 'green' : 'neutral'}>{rel.busy ? 'Confirming…' : rel.on ? 'On' : 'Off'}</Badge><Toggle on={rel.on} onChange={(v) => void rel.toggle(v)} label="Biometric release approval" /></>} />}
            <SRow icon={ShieldAlert} title="Withdrawal whitelist" sub="Only withdraw to saved accounts after a 24 h cool-down" right={<><Badge tone={whitelist ? 'green' : 'neutral'}>{whitelist ? 'On' : 'Off'}</Badge><Toggle on={whitelist} onChange={(v) => guard(() => { setPref('sec_whitelist', v); toast.success(`Whitelist ${v ? 'on' : 'off'}`) })()} label="Whitelist" /></>} />
            <SRow icon={AlertTriangle} title="Large transfer confirmation" sub="Extra email check above ₦1,000,000" right={<Toggle on={bigConfirm} onChange={(v) => guard(() => setPref('sec_large', v))()} label="Large transfer confirmation" />} />
            <SRow icon={Hourglass} title="Post-reset hold" sub="Pause withdrawals for 24 h after a password or 2FA reset" right={<Toggle on={hold} onChange={(v) => guard(() => setPref('sec_hold', v))()} label="Post-reset hold" />} />
          </Panel>
        </Reveal>

        <AnimatePresence>
          {codes && (
            <m.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <Panel title="Your backup codes" sub="Each code works once. Store them somewhere safe." action={<Button size="sm" variant="secondary" icon={Download} onClick={() => downloadText('blackstreet-backup-codes.txt', codes.join('\n'))}>Download</Button>}>
                <div className="grid grid-cols-4 gap-2.5">{codes.map((c) => <code key={c} className="rounded-[8px] bg-surface-2 px-3 py-2 text-center font-mono text-sm ring-1 ring-line">{c}</code>)}</div>
              </Panel>
            </m.div>
          )}
        </AnimatePresence>
      </div>

      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <div className="card relative overflow-hidden p-6">
            <div className="text-sm text-ink-2">Security score</div>
            <div className="mt-4 flex items-center gap-5">
              <div className="relative size-24">
                <svg viewBox="0 0 36 36" className="size-24 -rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" className="stroke-surface-3" strokeWidth="3" />
                  <m.circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" strokeLinecap="round" className={score >= 80 ? 'stroke-green' : score >= 60 ? 'stroke-gold' : 'stroke-amber'}
                    strokeDasharray="97.4" initial={{ strokeDashoffset: 97.4 }} animate={{ strokeDashoffset: 97.4 * (1 - score / 100) }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
                </svg>
                <NumberTicker value={score} className="absolute inset-0 grid place-items-center font-display text-2xl font-bold" />
              </div>
              <div className="text-sm">
                <div className="font-display text-lg font-bold">{score >= 80 ? 'Strong' : score >= 60 ? 'Good' : 'Needs work'}</div>
                <p className="mt-1 text-ink-2">{100 - score} points available below.</p>
              </div>
            </div>
            <ul className="mt-5 space-y-2.5 text-[13px]">
              {[
                ['Turn on 2FA', user.twoFA], ['Set a transaction PIN', user.pinSet], ...(LIVE ? [] : [['Save backup codes', !!codes]]), ['Enable withdrawal whitelist', whitelist],
              ].map(([t, ok]) => (
                <li key={t as string} className={cn('flex items-center gap-2', ok ? 'text-ink-3 line-through' : 'text-ink')}><Check className={cn('size-4', ok ? 'text-green' : 'text-line-strong')} />{t}</li>
              ))}
            </ul>
          </div>
        </Reveal>
        <Notice tone="blue" title="We never ask for your PIN">BlackStreet staff will never ask for your password, PIN or 2FA codes — in chat, by phone or by email.</Notice>
      </div>

      {/* change password */}
      <PasswordModal open={pw} onClose={() => setPw(false)} />

      {/* sessions */}
      <Modal open={showSess} onClose={() => setShowSess(false)} width={560}>
        <h3 className="font-display text-lg font-bold">Active sessions</h3>
        <div className="mt-4 divide-y divide-line rounded-[12px] border border-line">
          {sess.map((s) => (
            <div key={s.id} className="flex items-center gap-3.5 p-4">
              <IconBox icon={s.icon} tone="neutral" size={36} />
              <div className="flex-1"><div className="text-sm font-medium">{s.device} {s.current && <Badge tone="green" className="ml-1.5">This device</Badge>}</div><div className="text-xs text-ink-3">{s.where} · {s.when}</div></div>
              {!s.current && <Button size="sm" variant="ghost" icon={LogOut} onClick={() => { setSess((l) => l.filter((x) => x.id !== s.id)); toast.success(`Signed out of ${s.device}`) }}>Sign out</Button>}
            </div>
          ))}
        </div>
        <div className="mt-5 flex justify-end gap-2.5">
          <Button variant="destructive" disabled={sess.length < 2} onClick={() => { setSess((l) => l.filter((x) => x.current)); toast.success('Signed out of all other devices') }}>Sign out all others</Button>
          <Button variant="secondary" onClick={() => setShowSess(false)}>Done</Button>
        </div>
      </Modal>

      <PinSetup open={pinOpen} onClose={() => setPinOpen(false)} />
      {LIVE && <PayoutCodeSheet mode={wd.mode ?? 'on'} open={!!wd.mode} onClose={wd.close} />}
      {LIVE && <TwoFactorSetup open={tfa} onClose={() => setTfa(false)} />}

      <PinModal open={!!pending} onClose={() => setPending(null)} onOk={() => { pending?.(); toast.success('Security setting updated') }} />
    </div>
  )
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [f, setF] = useState({ cur: '', next: '', again: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setF({ cur: '', next: '', again: '' }) }, [open])
  const checks = [
    { t: 'At least 10 characters', ok: f.next.length >= 10 },
    { t: 'A number', ok: /\d/.test(f.next) },
    { t: 'An uppercase letter', ok: /[A-Z]/.test(f.next) },
    { t: 'A symbol', ok: /[^A-Za-z0-9]/.test(f.next) },
  ]
  const ok = f.cur.length > 0 && checks.every((c) => c.ok) && f.next === f.again
  return (
    <Modal open={open} onClose={onClose}>
      <h3 className="font-display text-lg font-bold">Change password</h3>
      <p className="mt-1 text-sm text-ink-2">Withdrawals pause for 24 hours after a password change.</p>
      <div className="mt-5 space-y-4">
        <Field label="Current password" type="password" value={f.cur} onChange={(e) => setF({ ...f, cur: e.target.value })} />
        <Field label="New password" type="password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
        <div className="grid grid-cols-2 gap-2 text-xs">{checks.map((c) => <span key={c.t} className={cn('flex items-center gap-1.5 transition-colors', c.ok ? 'text-green' : 'text-ink-3')}><Check className="size-3.5" />{c.t}</span>)}</div>
        <Field label="Confirm new password" type="password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} error={f.again && f.again !== f.next ? 'Passwords don’t match' : undefined} />
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button disabled={!ok} loading={busy} onClick={async () => {
          setBusy(true)
          if (LIVE) {
            const { authApi, errMsg } = await import('@/lib/api')
            try { await authApi.changePassword(f.cur, f.next) } catch (e) { setBusy(false); toast.error(errMsg(e)); return }
            setBusy(false); onClose(); toast.success('Password changed'); return
          }
          await sleep(900); setBusy(false); onClose(); toast.success('Password changed', { description: 'Other devices were signed out.' })
        }}>Update password</Button>
      </div>
    </Modal>
  )
}

/* -------------------------------- Account -------------------------------- */

function AccountTab() {
  const user = useApp((s) => s.user)
  const setUser = useApp((s) => s.setUser)
  const logout = useApp((s) => s.logout)
  const nav = useNavigate()
  const [editing, setEditing] = useState<null | 'email' | 'phone'>(null)
  const [val, setVal] = useState('')
  const [lang, setLang] = useState<'English (Nigeria)' | 'English (UK)' | 'Français'>('English (Nigeria)')
  const [tz, setTz] = useState<'Africa/Lagos (WAT)' | 'Europe/London (GMT)' | 'America/New_York (EST)'>('Africa/Lagos (WAT)')
  const [ccy, setCcy] = useState<'NGN — Naira' | 'USD — US Dollar'>('NGN — Naira')
  const [close, setClose] = useState<null | 'deactivate' | 'close'>(null)
  const [confirmText, setConfirmText] = useState('')
  const locked = user.kyc === 'approved'

  const rows: { label: string; value: string; lockedField?: boolean; edit?: 'email' | 'phone' }[] = [
    { label: 'Legal name', value: user.name, lockedField: locked },
    { label: 'Date of birth', value: '14 Jul 1994', lockedField: locked },
    { label: 'Email address', value: user.email, edit: 'email' },
    { label: 'Phone number', value: user.phone, edit: 'phone' },
    { label: 'Residential address', value: '12 Admiralty Way, Lekki Phase 1, Lagos' },
    { label: 'Nationality', value: 'Nigeria', lockedField: true },
  ]

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Account" sub="Your personal details and how BlackStreet talks to you." />
        <Reveal>
          <Panel title="Personal information" sub={locked ? 'Verified fields are locked. Contact support to change them.' : 'Verify your identity to lock these fields.'} bodyClass="p-0">
            {rows.map((r) => (
              <SRow key={r.label} title={<span className="font-normal text-ink-2">{r.label}</span>} sub={<span className="text-sm text-ink">{r.value}</span>}
                right={r.lockedField ? <Badge icon={Lock}>Locked</Badge> : r.edit ? <Button size="sm" variant="secondary" onClick={() => { setVal(r.value); setEditing(r.edit!) }}>Edit</Button> : <Button size="sm" variant="ghost" onClick={() => toast('Address changes need a recent utility bill', { description: 'Upload one under Documents.' })}>Update</Button>} />
            ))}
          </Panel>
        </Reveal>
        <Reveal delay={0.05}>
          <Panel title="Language & region">
            <div className="grid grid-cols-3 gap-4">
              <Select label="Language" icon={Globe} value={lang} onChange={(v) => { setLang(v); toast.success(`Language set to ${v}`) }} options={['English (Nigeria)', 'English (UK)', 'Français'] as const} />
              <Select label="Time zone" value={tz} onChange={setTz} options={['Africa/Lagos (WAT)', 'Europe/London (GMT)', 'America/New_York (EST)'] as const} />
              <Select label="Display currency" value={ccy} onChange={setCcy} options={['NGN — Naira', 'USD — US Dollar'] as const} />
            </div>
          </Panel>
        </Reveal>
        <Reveal delay={0.1}>
          <Panel title="Account closure" bodyClass="p-0">
            <SRow icon={Moon} tone="amber" title="Deactivate account" sub="Hide your profile and pause offers. Come back any time." right={<Button size="sm" variant="secondary" onClick={() => setClose('deactivate')}>Deactivate</Button>} />
            <SRow icon={Trash2} tone="red" title="Close account" sub="Permanently close after withdrawing all balances. This can’t be undone." right={<Button size="sm" variant="destructive" onClick={() => { setConfirmText(''); setClose('close') }}>Close account</Button>} />
          </Panel>
        </Reveal>
      </div>

      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <div className="card p-6 text-center">
            <Avatar name={user.name} src={user.avatar} size={72} className="mx-auto" online />
            <div className="mt-3 font-display text-lg font-bold">{user.name}</div>
            <div className="font-mono text-sm text-ink-3">{user.handle}</div>
            <div className="mt-3 flex justify-center gap-2">{locked && <Verified />}<Badge tone="gold">Tier {user.tier}</Badge></div>
            <Button variant="secondary" block className="mt-5" to="/profile">View public profile</Button>
          </div>
        </Reveal>
        <Notice title="Why some fields are locked">Your legal name and date of birth must match your ID so payouts and escrow releases reach the right person.</Notice>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} width={440}>
        <h3 className="font-display text-lg font-bold">Update {editing === 'email' ? 'email address' : 'phone number'}</h3>
        <p className="mt-1 text-sm text-ink-2">We’ll send a code to confirm the change.</p>
        <Field className="mt-5" label={editing === 'email' ? 'New email' : 'New phone'} icon={editing === 'email' ? Mail : Smartphone} value={val} onChange={(e) => setVal(e.target.value)}
          error={editing === 'email' && val && !/^\S+@\S+\.\S+$/.test(val) ? 'Enter a valid email' : undefined} />
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
          <Button disabled={!val.trim() || (editing === 'email' && !/^\S+@\S+\.\S+$/.test(val))} onClick={() => { if (LIVE) { setEditing(null); toast('Changing your ' + (editing === 'email' ? 'email' : 'phone number') + ' is coming soon'); return } setUser(editing === 'email' ? { email: val.trim() } : { phone: val.trim() }); setEditing(null); toast.success('Updated', { description: 'Confirmation code verified (simulated).' }) }}>Save</Button>
        </div>
      </Modal>

      <Modal open={!!close} onClose={() => setClose(null)} width={460}>
        <IconBox icon={close === 'close' ? Trash2 : Moon} tone={close === 'close' ? 'red' : 'amber'} size={44} />
        <h3 className="mt-4 font-display text-lg font-bold">{close === 'close' ? 'Close your account?' : 'Deactivate your account?'}</h3>
        <p className="mt-1 text-sm text-ink-2">{close === 'close' ? 'Open orders and disputes must be settled first. Type CLOSE to confirm.' : 'Your offers will be paused and your profile hidden. Signing in again reactivates it.'}</p>
        {close === 'close' && <Field className="mt-4" placeholder="CLOSE" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />}
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setClose(null)}>Keep account</Button>
          <Button variant="destructive" disabled={close === 'close' && confirmText !== 'CLOSE'} onClick={() => { setClose(null); logout(); toast(close === 'close' ? 'Account closure requested' : 'Account deactivated'); nav('/') }}>{close === 'close' ? 'Close account' : 'Deactivate'}</Button>
        </div>
      </Modal>
    </div>
  )
}

/* ----------------------------- Notifications ----------------------------- */

function NotificationsTab() {
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const [from, setFrom] = useState<string>('22:00')
  const [to, setTo] = useState<string>('07:00')
  const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)

  const channels = [
    { key: 'push', icon: Bell, t: 'Push', sub: 'Phone and browser' },
    { key: 'email', icon: Mail, t: 'Email', sub: 'adeola@…' },
    { key: 'sms', icon: MessageSquare, t: 'SMS', sub: 'Security only by default' },
  ]
  const money = [
    { k: 'p2p', t: 'P2P orders & escrow', sub: 'New orders, payments marked, releases', always: true },
    { k: 'sec', t: 'Security alerts', sub: 'Sign-ins, password and PIN changes', always: true },
    { k: 'agent', t: 'Agent requests', sub: 'Quotes, acceptance and funding' },
  ]
  const community = [
    { k: 'comm', t: 'Community activity', sub: 'Replies, mentions and new posts' },
    { k: 'live', t: 'Live rooms', sub: 'When rooms you follow go live' },
    { k: 'mkt', t: 'Product news & offers', sub: 'New features and promotions' },
  ]
  const Matrix = ({ items }: { items: typeof money }) => (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,72px)] border-b border-line px-6 py-2.5 text-xs text-ink-3">
        <span>Alert</span>{channels.map((c) => <span key={c.key} className="text-center">{c.t}</span>)}
      </div>
      {items.map((it) => (
        <div key={it.k} className="grid grid-cols-[minmax(0,1fr)_repeat(3,72px)] items-center border-b border-line px-6 py-3.5 last:border-b-0">
          <div><div className="flex items-center gap-2 text-sm font-medium">{it.t}{it.always && <Badge icon={Lock} className="py-0 text-[10px]">Always on</Badge>}</div><div className="text-[13px] text-ink-2">{it.sub}</div></div>
          {channels.map((c) => {
            const key = `${it.k}_${c.key}`
            const lockedOn = it.always && c.key !== 'sms'
            return <div key={c.key} className={cn('flex justify-center', lockedOn && 'pointer-events-none opacity-60')}><Toggle on={lockedOn || !!prefs[key]} onChange={(v) => setPref(key, v)} label={`${it.t} ${c.t}`} /></div>
          })}
        </div>
      ))}
    </div>
  )

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Notifications" sub="Choose what reaches you, and where." action={<Button variant="secondary" to="/notifications">Open inbox</Button>} />
        <Reveal>
          <div className="grid grid-cols-3 gap-4">
            {channels.map((c) => {
              const on = Object.entries(prefs).some(([k, v]) => k.endsWith('_' + c.key) && v)
              return (
                <div key={c.key} className="card p-4">
                  <div className="flex items-center justify-between gap-2">
                    <IconBox icon={c.icon} tone={on ? 'green' : 'neutral'} size={38} />
                    <Badge tone={on ? 'green' : 'neutral'}>{on ? 'Active' : 'Off'}</Badge>
                  </div>
                  <div className="mt-3 text-sm font-medium">{c.t}</div>
                  <div className="truncate text-xs text-ink-3">{c.sub}</div>
                </div>
              )
            })}
          </div>
        </Reveal>
        <Reveal delay={0.05}><Panel title="Money & escrow" sub="Escrow and security alerts can’t be turned off in-app." bodyClass="p-0"><Matrix items={money} /></Panel></Reveal>
        <Reveal delay={0.1}><Panel title="Community & product" bodyClass="p-0"><Matrix items={community} /></Panel></Reveal>
      </div>
      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <div className="card p-5">
            <div className="flex items-center justify-between"><div className="flex items-center gap-2 font-medium"><Moon className="size-4 text-gold" />Quiet hours</div><Toggle on={!!prefs.quiet} onChange={(v) => setPref('quiet', v)} label="Quiet hours" /></div>
            <p className="mt-2 text-[13px] text-ink-2">Mute non-urgent alerts overnight. Escrow and security alerts still come through.</p>
            <div className={cn('mt-4 grid grid-cols-2 gap-3 transition-opacity', !prefs.quiet && 'pointer-events-none opacity-40')}>
              <Select label="From" value={from} onChange={setFrom} options={hours} />
              <Select label="To" value={to} onChange={setTo} options={hours} />
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <div className="card p-5">
            <div className="flex items-center justify-between"><div className="flex items-center gap-2 font-medium"><Mail className="size-4 text-gold" />Daily email digest</div><Toggle on={!!prefs.digest} onChange={(v) => setPref('digest', v)} label="Daily digest" /></div>
            <p className="mt-2 text-[13px] text-ink-2">One summary at 8:00 WAT with rates, orders and community highlights.</p>
          </div>
        </Reveal>
      </div>
    </div>
  )
}

/* ---------------------------- Payment methods ---------------------------- */

const BANKS = ['GTBank', 'Access Bank', 'Zenith Bank', 'First Bank', 'UBA', 'Kuda', 'Opay', 'Moniepoint'] as const

function PaymentsTab() {
  const banks = useApp((s) => s.bankAccounts)
  const addBank = useApp((s) => s.addBank)
  const removeBank = useApp((s) => s.removeBank)
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const user = useApp((s) => s.user)
  const [add, setAdd] = useState(false)
  const [bank, setBank] = useState<(typeof BANKS)[number]>('Zenith Bank')
  const [acct, setAcct] = useState('')
  const [resolving, setResolving] = useState(false)
  const [resolved, setResolved] = useState(false)
  const [rm, setRm] = useState<string | null>(null)
  const [defaultId, setDefaultId] = useState<string | undefined>(banks.find((b) => b.isDefault)?.id ?? banks[0]?.id)

  useEffect(() => {
    setResolved(false)
    if (acct.length !== 10) return
    setResolving(true)
    const t = setTimeout(() => { setResolving(false); setResolved(true) }, 900)
    return () => clearTimeout(t)
  }, [acct, bank])

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Payment methods" sub="Where you receive P2P payments and withdrawals." action={<Button icon={Plus} onClick={() => { setAcct(''); setAdd(true) }}>Add bank account</Button>} />
        <Reveal>
          <Panel title="Bank accounts" sub="Accounts must be in your verified name." bodyClass="p-0">
            <AnimatePresence initial={false}>
              {banks.map((b) => (
                <m.div key={b.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <SRow icon={Landmark} tone="gold" title={<>{b.bank}{b.id === defaultId && <Badge tone="gold" icon={Star}>Default</Badge>}</>} sub={<span className="font-mono">{user.name} · ••••{b.last4}</span>}
                    right={<>{b.id !== defaultId && <Button size="sm" variant="ghost" onClick={() => { setDefaultId(b.id); toast.success(`${b.bank} is now your default`) }}>Make default</Button>}<Button size="icon" variant="ghost" aria-label="Remove" onClick={() => setRm(b.id)}><Trash2 className="size-4" /></Button></>} />
                </m.div>
              ))}
            </AnimatePresence>
            {banks.length === 0 && <div className="px-6 py-8 text-center text-sm text-ink-2">No bank accounts yet.</div>}
          </Panel>
        </Reveal>
        <Reveal delay={0.05}>
          <Panel title="Mobile wallets" bodyClass="p-0">
            <SRow icon={Wallet} tone="green" title="Opay wallet" sub={LIVE ? 'Receive payments to Opay' : <span className="font-mono">{user.phone}</span>} right={LIVE ? <Badge>Coming soon</Badge> : <Badge tone="green">Linked</Badge>} />
            <SRow icon={Wallet} title="PalmPay" sub="Receive P2P payments to PalmPay" right={<Button size="sm" variant="secondary" onClick={() => (LIVE ? toast('Mobile wallets are coming soon') : toast.success('PalmPay linked (simulated)'))}>Link</Button>} />
          </Panel>
        </Reveal>
        <Reveal delay={0.1}>
          <Panel title="Crypto withdrawal addresses" bodyClass="p-0">
            <SRow icon={Bitcoin} tone="green" title={<>USDT · TRC-20 <Badge>Whitelisted</Badge></>} sub={<span className="font-mono">TQ7n…k9Pd2</span>} right={<CopyBtn text="TQ7nB4mXr8a1QWzY3vE6uLk9Pd2" small />} />
            <SRow icon={Bitcoin} tone="blue" title="USDT · BEP-20" sub={<span className="font-mono">0x8f3…a41C</span>} right={<CopyBtn text="0x8f3c2d9e1b7a0f6e4d5c3b2a1f0e9d8c7b6aa41C" small />} />
          </Panel>
        </Reveal>
      </div>
      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <Panel title="Payout defaults">
            <div className="space-y-4 text-sm">
              {[
                { k: 'pay_auto', t: 'Auto-withdraw P2P proceeds', s: 'Send completed sales to your default bank' },
                { k: 'pay_instant', t: 'Prefer instant transfers', s: 'Uses NIP where the bank supports it' },
                { k: 'pay_round', t: 'Round up to the nearest ₦100', s: 'Difference stays in your wallet' },
              ].map((r) => (
                <div key={r.k} className="flex items-start justify-between gap-3">
                  <div><div className="font-medium">{r.t}</div><div className="text-[13px] text-ink-2">{r.s}</div></div>
                  <Toggle on={!!prefs[r.k]} onChange={(v) => setPref(r.k, v)} label={r.t} />
                </div>
              ))}
            </div>
          </Panel>
        </Reveal>
        <Notice tone="amber" title="New accounts wait 24 hours" action={<Button size="sm" variant="link" className="px-0" to="/settings/security">Whitelist settings</Button>}>With the withdrawal whitelist on, new accounts can receive money 24 hours after you add them.</Notice>
      </div>

      <Modal open={add} onClose={() => setAdd(false)} width={460}>
        {LIVE ? (<><h3 className="font-display text-lg font-bold">Add bank account</h3><LiveAddBank className="mt-5" onCancel={() => setAdd(false)} onDone={() => setAdd(false)} /></>) : (<>
        <h3 className="font-display text-lg font-bold">Add bank account</h3>
        <p className="mt-1 text-sm text-ink-2">We’ll check the account name matches your verified name.</p>
        <div className="mt-5 space-y-4">
          <Select label="Bank" icon={Landmark} value={bank} onChange={setBank} options={BANKS} />
          <Field label="Account number" inputMode="numeric" maxLength={10} value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, '').slice(0, 10))} hint={acct.length < 10 ? `${10 - acct.length} digits to go` : undefined} />
          <AnimatePresence>
            {(resolving || resolved) && (
              <m.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2.5 rounded-[10px] bg-green-soft px-3.5 py-2.5 text-sm">
                {resolving ? <span className="text-ink-2">Checking account…</span> : <><Check className="size-4 text-green" /><span className="font-medium">{user.name.toUpperCase()}</span></>}
              </m.div>
            )}
          </AnimatePresence>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setAdd(false)}>Cancel</Button>
          <Button disabled={!resolved} onClick={() => { addBank(bank, acct.slice(-4)); setAdd(false); toast.success(`${bank} ••••${acct.slice(-4)} added`) }}>Add account</Button>
        </div>
      </>)}
      </Modal>

      <Modal open={!!rm} onClose={() => setRm(null)} width={420}>
        <h3 className="font-display text-lg font-bold">Remove this account?</h3>
        <p className="mt-1 text-sm text-ink-2">Open offers using it will switch to your default account.</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setRm(null)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { const b = banks.find((x) => x.id === rm); removeBank(rm!); if (rm === defaultId) setDefaultId(banks.find((x) => x.id !== rm)?.id); setRm(null); toast.success(`${b?.bank} removed`) }}>Remove</Button>
        </div>
      </Modal>
    </div>
  )
}

/* ------------------------------ Limits & tiers ------------------------------ */

const TIERS = [
  { tier: 1, name: 'Starter', p2p: 500_000, withdraw: 300_000, req: 'Phone + email' },
  { tier: 2, name: 'Verified', p2p: 5_000_000, withdraw: 5_000_000, req: 'BVN, ID and selfie' },
  { tier: 3, name: 'Pro', p2p: 50_000_000, withdraw: 25_000_000, req: 'Address proof + source of funds' },
]

function LimitsTab() {
  const user = useApp((s) => s.user)
  const orders = useApp((s) => s.orders)
  const [req, setReq] = useState(false)
  const [amt, setAmt] = useState('')
  const [why, setWhy] = useState<'Business purchase' | 'School fees' | 'Property' | 'Other'>('Business purchase')
  const t = TIERS[user.tier - 1]
  const next = TIERS[user.tier]
  const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0)
  const usedP2P = Math.min(t.p2p, orders.filter((o) => o.createdAt >= dayStart.getTime()).reduce((a, o) => a + o.ngn, 0) + 120_000)
  const limits = [
    { t: 'Daily P2P volume', used: usedP2P, max: t.p2p },
    { t: 'Daily withdrawals', used: Math.round(t.withdraw * 0.18), max: t.withdraw },
    { t: 'Monthly agent funding', used: Math.round(t.p2p * 0.4), max: t.p2p * 4 },
  ]

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Limits & tiers" sub="Limits reset daily at 00:00 WAT." />
        <Reveal>
          <div className="card relative overflow-hidden p-6">
            <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-gold/10 blur-3xl" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <IconBox icon={Gauge} solid size={48} />
                <div><div className="text-sm text-ink-2">Current tier</div><div className="font-display text-2xl font-bold">Tier {t.tier} · {t.name}</div></div>
              </div>
              {next ? <Button to="/verification">Upgrade to Tier {next.tier}</Button> : <Badge tone="gold">Highest tier</Badge>}
            </div>
            <div className="mt-6 flex gap-2">
              {TIERS.map((x) => <div key={x.tier} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full bg-gold" initial={{ width: 0 }} animate={{ width: x.tier <= user.tier ? '100%' : 0 }} transition={{ duration: 0.8, delay: x.tier * 0.15 }} /></div>)}
            </div>
            <div className="mt-2 flex justify-between text-xs text-ink-3">{TIERS.map((x) => <span key={x.tier}>Tier {x.tier}</span>)}</div>
          </div>
        </Reveal>
        <Reveal delay={0.05}>
          <Panel title="Today’s usage">
            <div className="space-y-5">
              {limits.map((l) => {
                const p = Math.min(100, (l.used / l.max) * 100)
                return (
                  <div key={l.t}>
                    <div className="flex justify-between text-sm"><span>{l.t}</span><span className="num text-ink-2"><span className="text-ink">{ngn(l.used)}</span> / {ngn(l.max)}</span></div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3"><m.div className={cn('h-full rounded-full', p > 85 ? 'bg-amber' : 'bg-gold')} initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} /></div>
                    <div className="mt-1 text-xs text-ink-3">{ngn(l.max - l.used)} left</div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </Reveal>
        <Reveal delay={0.1}>
          <Panel title="Daily limits by tier" bodyClass="p-0">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-ink-3"><th className="px-6 py-3 font-medium">Tier</th><th className="font-medium">P2P volume</th><th className="font-medium">Withdrawals</th><th className="px-6 font-medium">Requirements</th></tr></thead>
              <tbody>
                {TIERS.map((x) => (
                  <tr key={x.tier} className={cn('border-t border-line', x.tier === user.tier && 'bg-gold-soft')}>
                    <td className="px-6 py-3.5 font-medium">Tier {x.tier} · {x.name} {x.tier === user.tier && <Badge tone="gold" className="ml-1">You</Badge>}</td>
                    <td className="num">{ngn(x.p2p)}</td><td className="num">{ngn(x.withdraw)}</td><td className="px-6 text-ink-2">{x.req}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </Reveal>
      </div>
      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <Panel title={next ? `Unlock Tier ${next.tier}` : 'You’re at the top'}>
            {next ? (
              <ol className="space-y-3.5 text-sm">
                {(user.tier === 1 ? ['Verify BVN', 'Upload a government ID', 'Take a liveness selfie'] : ['Upload proof of address', 'Declare source of funds', 'Short video call']).map((s, i) => (
                  <li key={s} className="flex items-center gap-3"><span className="grid size-6 place-items-center rounded-full bg-surface-3 text-xs font-semibold ring-1 ring-line">{i + 1}</span>{s}</li>
                ))}
                <Button block className="mt-2" to="/verification">Start — about 4 min</Button>
              </ol>
            ) : <p className="text-sm text-ink-2">Need more? Request a one-off exception below.</p>}
          </Panel>
        </Reveal>
        <div className="card p-5">
          <div className="font-medium">Need a one-off increase?</div>
          <p className="mt-1 text-[13px] text-ink-2">For large one-time payments like school fees or property.</p>
          <Button variant="secondary" block className="mt-4" onClick={() => setReq(true)}>Request exception</Button>
        </div>
      </div>

      <Modal open={req} onClose={() => setReq(false)} width={460}>
        <h3 className="font-display text-lg font-bold">Request a limit exception</h3>
        <div className="mt-5 space-y-4">
          <Field label="Amount needed (₦)" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d]/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','))} />
          <Select label="Purpose" value={why} onChange={setWhy} options={['Business purchase', 'School fees', 'Property', 'Other'] as const} />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button variant="ghost" onClick={() => setReq(false)}>Cancel</Button>
          <Button disabled={!amt} onClick={() => { setReq(false); setAmt(''); toast.success('Request sent', { description: 'Compliance usually replies within 2 business hours.' }) }}>Submit request</Button>
        </div>
      </Modal>
    </div>
  )
}

/* ------------------------------- Appearance ------------------------------- */

function AppearanceTab() {
  const theme = useApp((s) => s.theme)
  const reduce = useApp((s) => s.reduceMotion)
  const accent = useApp((s) => s.accent)
  const hide = useApp((s) => s.hideBalances)
  const toggleHide = useApp((s) => s.toggleHide)
  const setAppearance = useApp((s) => s.setAppearance)
  const wallet = useApp((s) => s.wallet)

  const themes = [
    { v: 'dark' as const, t: 'Dark', icon: Moon, bg: '#090909', s: '#171717' },
    { v: 'dim' as const, t: 'Dim', icon: Moon, bg: '#141518', s: '#25272c' },
    { v: 'light' as const, t: 'Light', icon: Sun, bg: '#f5f4f0', s: '#e5e1d8' },
    { v: 'system' as const, t: 'Match system', icon: Laptop, bg: 'linear-gradient(135deg,#090909 50%,#f5f4f0 50%)', s: '#8a857b55' },
  ]
  const accents = [
    { v: 'gold' as const, c: '#d5ad62', t: 'Gold' },
    { v: 'green' as const, c: '#24c78a', t: 'Emerald' },
    { v: 'blue' as const, c: '#5b9bff', t: 'Ocean' },
    { v: 'violet' as const, c: '#a78bfa', t: 'Violet' },
  ]

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Appearance" sub="Changes apply instantly on this device." />
        <Reveal>
          <Panel title="Theme">
            <div className="grid grid-cols-4 gap-4">
              {themes.map((th) => (
                <button key={th.v} onClick={() => setAppearance({ theme: th.v })} className={cn('group rounded-[14px] border p-3 text-left transition-all', theme === th.v ? 'border-gold ring-2 ring-gold/30' : 'border-line hover:border-line-strong')}>
                  <div className="h-24 overflow-hidden rounded-[10px] p-2.5" style={{ background: th.bg }}>
                    <div className="h-2 w-12 rounded-full" style={{ background: th.s }} />
                    <div className="mt-2 grid grid-cols-3 gap-1.5">{[0, 1, 2].map((i) => <div key={i} className="h-10 rounded-[6px]" style={{ background: th.s }} />)}</div>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-sm font-medium"><span className="flex items-center gap-2"><th.icon className="size-4 text-ink-2" />{th.t}</span>{theme === th.v && <Check className="size-4 text-gold" />}</div>
                </button>
              ))}
            </div>
          </Panel>
        </Reveal>
        <Reveal delay={0.05}>
          <Panel title="Accent colour">
            <div className="flex gap-4">
              {accents.map((a) => (
                <button key={a.v} onClick={() => setAppearance({ accent: a.v })} className="flex flex-col items-center gap-2 text-xs text-ink-2">
                  <span className={cn('grid size-11 place-items-center rounded-full transition-transform hover:scale-110', accent === a.v && 'ring-2 ring-offset-2 ring-offset-surface')} style={{ background: a.c, ['--tw-ring-color' as string]: a.c }}>
                    {accent === a.v && <Check className="size-5 text-black" />}
                  </span>
                  {a.t}
                </button>
              ))}
            </div>
          </Panel>
        </Reveal>
        <Reveal delay={0.1}>
          <Panel title="Display" bodyClass="p-0">
            <SRow icon={Eye} title="Hide balances" sub="Mask amounts until you tap them" right={<Toggle on={hide} onChange={toggleHide} label="Hide balances" />} />
            <SRow icon={Monitor} title="Reduce motion" sub="Turn off smooth scrolling and most animations" right={<Toggle on={reduce} onChange={(v) => setAppearance({ reduceMotion: v })} label="Reduce motion" />} />
          </Panel>
        </Reveal>
      </div>
      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <div className="card p-5">
            <div className="text-sm text-ink-2">Live preview</div>
            <div className="mt-4 rounded-[14px] border border-line bg-bg p-4">
              <div className="text-xs text-ink-3">Available balance</div>
              <div className="mt-1 font-display text-2xl font-bold num">{hide ? '₦ ••••••' : ngn(wallet.available)}</div>
              <div className="mt-4 flex gap-2"><Button size="sm">Deposit</Button><Button size="sm" variant="secondary">Withdraw</Button></div>
              <div className="mt-4 flex items-center justify-between rounded-[10px] bg-surface-2 p-3 text-sm"><span>Escrow</span><Badge tone="gold">Reserved</Badge></div>
            </div>
          </div>
        </Reveal>
        <Notice title="Saved to this browser">Appearance settings are stored on this device only.</Notice>
      </div>
    </div>
  )
}

/* ------------------------------- Documents ------------------------------- */

function DocumentsTab() {
  const user = useApp((s) => s.user)
  const txns = useApp((s) => s.txns)
  const [year, setYear] = useState<'2026' | '2025'>('2026')
  const [exporting, setExporting] = useState(false)
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i - 1); return d })
  const kycDocs = [
    { t: 'BVN', s: 'Bank Verification Number', ok: user.tier >= 2 },
    { t: 'Government ID', s: 'National ID / passport', ok: user.kyc === 'approved' },
    { t: 'Liveness selfie', s: 'Face match', ok: user.kyc === 'approved' },
    { t: 'Proof of address', s: 'Utility bill under 3 months', ok: user.tier >= 3 },
  ]
  const statement = (d: Date) => {
    const lines = ['Date,Reference,Description,Amount (NGN),Status', ...txns.map((t) => `${fmtDate(t.at)},${t.id},"${t.title}",${t.amount},${t.status}`)]
    downloadText(`blackstreet-statement-${d.toLocaleString('en', { month: 'short' }).toLowerCase()}-${d.getFullYear()}.csv`, lines.join('\n'))
    toast.success('Statement downloaded')
  }

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_300px] gap-6">
      <div className="space-y-6">
        <Head title="Documents" sub="Verification files, statements and your data." />
        <Reveal>
          <Panel title="Verification documents" bodyClass="p-0">
            {kycDocs.map((d) => (
              <SRow key={d.t} icon={FileText} tone={d.ok ? 'green' : 'neutral'} title={d.t} sub={d.s}
                right={d.ok ? <Badge tone="green" icon={Check}>Verified</Badge> : user.kyc === 'review' && d.t !== 'Proof of address' ? <Badge tone="amber">In review</Badge> : <Button size="sm" variant="secondary" to="/verification">Upload</Button>} />
            ))}
          </Panel>
        </Reveal>
        <Reveal delay={0.05}>
          <Panel title="Monthly statements" action={<Select value={year} onChange={setYear} options={['2026', '2025'] as const} className="w-28" />} bodyClass="p-0">
            {months.map((d) => (
              <SRow key={d.toISOString()} icon={FileText} tone="gold" title={`${d.toLocaleString('en', { month: 'long' })} ${year}`} sub="Wallet, P2P and agent activity · CSV"
                right={<Button size="sm" variant="ghost" icon={Download} onClick={() => statement(new Date(+year, d.getMonth(), 1))}>Download</Button>} />
            ))}
          </Panel>
        </Reveal>
      </div>
      <div className="space-y-5 pt-[68px]">
        <Reveal delay={0.1}>
          <Panel title="Tax & reporting">
            <p className="text-[13px] text-ink-2">An annual summary of gains, fees and P2P volume for your tax filing.</p>
            <Button variant="secondary" icon={Download} block className="mt-4" onClick={() => { downloadText(`blackstreet-tax-summary-${year}.txt`, `BlackStreet annual summary ${year}\nName: ${user.name}\nTransactions: ${txns.length}\nTotal in: ${ngn(txns.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0))}\nTotal out: ${ngn(Math.abs(txns.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0)))}\n`); toast.success('Tax summary downloaded') }}>Annual summary ({year})</Button>
          </Panel>
        </Reveal>
        <Reveal delay={0.15}>
          <Panel title="Data & retention">
            <p className="text-[13px] text-ink-2">We keep transaction records for 5 years as required by Nigerian regulations.</p>
            <Button variant="secondary" block className="mt-4" loading={exporting} onClick={async () => { setExporting(true); await sleep(1200); setExporting(false); downloadText('blackstreet-my-data.json', JSON.stringify({ user, txns }, null, 2)); toast.success('Your data export is ready') }}>Export my data</Button>
          </Panel>
        </Reveal>
      </div>
    </div>
  )
}

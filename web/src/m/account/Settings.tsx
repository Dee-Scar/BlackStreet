import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import {
  Bell, BellRing, Check, ChevronRight, CircleCheck, CreditCard, Download, Eye, FileText, Gauge, Globe, KeyRound, Landmark, Laptop, Palette, Plus, Scale, ScanFace, ShieldCheck,
  Smartphone, Trash2, User,
} from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MHeader, MSheet } from '@/components/mobile'
import { cn, downloadText, ngn } from '@/lib/utils'
import { mBtn } from '@/m/p2p/shared'
import { LIVE } from '@/lib/env'
import { LiveAddBank } from '@/components/live/AddBank'
import { PinSetup } from '@/components/live/PinSetup'
import { useLive } from '@/store/liveState'
import { useAppLockSwitch, useReleaseBioSwitch } from '@/components/live/AppLock'
import { PayoutCodeSheet, usePayoutSwitch } from '@/components/live/PayoutCode'
import { TwoFactorSetup, disableTwoFactor } from '@/components/live/TwoFactorSetup'

/** iOS-style switch (green when on, per M40 designs). */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cn('relative h-[30px] w-[50px] shrink-0 rounded-full border transition-colors', on ? 'border-green bg-green' : 'border-line-strong bg-surface-3')}>
      <m.span layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} className={cn('absolute top-[3px] size-[22px] rounded-full shadow', on ? 'right-[3px] bg-white' : 'left-[3px] bg-ink-3')} />
    </button>
  )
}
const Group = ({ title, children }: { title?: string; children: ReactNode }) => (
  <section className="mt-5 first:mt-0">
    {title && <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">{title}</p>}
    <div className="rounded-[16px] border border-line bg-surface px-4">{children}</div>
  </section>
)
const Line = ({ i, children }: { i: number; children: ReactNode }) => <div className={cn('flex items-center gap-3 py-3.5', i > 0 && 'border-t border-line')}>{children}</div>

const TITLES: Record<string, string> = { menu: 'Settings', account: 'Personal details', security: 'Security', payments: 'Payment methods', limits: 'Limits & tiers', notifications: 'Notifications', appearance: 'Appearance', language: 'Language & region', documents: 'Documents & statements', terms: 'Terms and policies' }

export default function MSettings() {
  const { tab = 'menu' } = useParams()
  const t = TITLES[tab] ? tab : 'menu'
  useTitle(TITLES[t]!)
  return (
    <div>
      <MHeader back={t === 'menu' ? '/profile' : '/settings/menu'} title={TITLES[t]} />
      <AnimatePresence mode="wait">
        <m.div key={t} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {t === 'menu' && <Menu />}
          {t === 'security' && <Security />}
          {t === 'notifications' && <Notifications />}
          {t === 'account' && <Account />}
          {t === 'payments' && <Payments />}
          {t === 'limits' && <Limits />}
          {t === 'appearance' && <Appearance />}
          {t === 'language' && <Language />}
          {(t === 'documents' || t === 'terms') && <Docs terms={t === 'terms'} />}
        </m.div>
      </AnimatePresence>
    </div>
  )
}

function Menu() {
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const banks = useApp((s) => s.bankAccounts.length)
  const theme = useApp((s) => s.theme)
  const isAdmin = useLive((s) => s.isAdmin)
  const item = (I: typeof User, l: string, to: string, v?: string, tone?: string) => ({ I, l, to, v, tone })
  const groups: [string, ReturnType<typeof item>[]][] = [
    ['Account', [item(User, 'Personal details', 'account', `Tier ${user.tier} verified`, 'text-gold'), item(ShieldCheck, 'Security', 'security', user.twoFA ? 'Face ID on' : '2FA off', user.twoFA ? 'text-green' : 'text-red'), item(CreditCard, 'Payment methods', 'payments', `${banks} saved`), item(Gauge, 'Limits & tiers', 'limits', user.tier >= 2 ? '₦5m daily' : '₦500k daily')]],
    ['Preferences', [item(Bell, 'Notifications', 'notifications'), item(Palette, 'Appearance', 'appearance', theme[0]!.toUpperCase() + theme.slice(1)), item(Globe, 'Language & region', 'language', 'English · NGN')]],
    ['Legal', [item(FileText, 'Documents & statements', 'documents'), item(Scale, 'Terms and policies', 'terms')]],
  ]
  return (
    <>
      <button type="button" onClick={() => nav('/settings/account')} className="flex w-full items-center gap-3 rounded-[16px] border border-line bg-surface p-4 text-left">
        <Avatar name={user.name} src={user.avatar} size={44} />
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{user.name}</span><span className="block truncate text-xs text-ink-3">{user.email}</span></span>
        <ChevronRight className="size-4 text-ink-3" />
      </button>
      {isAdmin && (
        <Group title="Admin">
          <button type="button" onClick={() => nav('/admin')} className="flex w-full items-center gap-3 py-3.5 text-left">
            <ShieldCheck className="size-[18px] text-gold" /><span className="flex-1 text-[15px] font-medium">Admin dashboard</span><span className="text-xs text-ink-3">Users · support</span><ChevronRight className="size-4 text-ink-3" />
          </button>
        </Group>
      )}
      {groups.map(([g, rows]) => (
        <Group key={g} title={g}>
          {rows.map((r, i) => (
            <button key={r.l} type="button" onClick={() => nav(`/settings/${r.to}`)} className={cn('flex w-full items-center gap-3 py-3.5 text-left', i > 0 && 'border-t border-line')}>
              <r.I className="size-[18px] text-ink-2" /><span className="flex-1 text-[15px] font-medium">{r.l}</span>
              {r.v && <span className={cn('text-xs', r.tone ?? 'text-ink-3')}>{r.v}</span>}<ChevronRight className="size-4 text-ink-3" />
            </button>
          ))}
        </Group>
      ))}
    </>
  )
}

function Security() {
  const user = useApp((s) => s.user)
  const setUser = useApp((s) => s.setUser)
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const bio = useAppLockSwitch()
  const rel = useReleaseBioSwitch()
  const wd = usePayoutSwitch()
  const [tfa, setTfa] = useState(false)
  const [pinOpen, setPinOpen] = useState(false)
  const [sessions, setSessions] = useState<{ d: string; s: string; I: typeof Smartphone; me?: boolean }[]>(LIVE ? [{ d: 'This device', s: 'Signed in now', I: Smartphone, me: true }] : [{ d: 'This phone', s: 'Lagos, NG · this device', I: Smartphone, me: true }, { d: 'Chrome · Windows', s: 'Lagos, NG · 2 days ago', I: Laptop }])
  const items: [typeof ScanFace, string, string, boolean, (v: boolean) => void][] = [
    LIVE ? [ScanFace, bio.name === 'Face ID' ? 'Face ID unlock' : 'Face / fingerprint unlock', bio.busy ? 'Setting up…' : bio.on ? 'Asked each time you open the app' : 'Lock the app with ' + bio.name, bio.on, (v) => void bio.toggle(v)] : [ScanFace, 'Face ID unlock', 'Required to open the app', prefs.faceid ?? true, (v) => setPref('faceid', v)],
    [ShieldCheck, 'Two-factor authentication', 'Authenticator app', user.twoFA, (v) => (LIVE ? (v ? setTfa(true) : void disableTwoFactor()) : setUser({ twoFA: v }))],
    LIVE ? [KeyRound, 'Withdrawal passcode', wd.on ? '6-digit code on every payout' : 'Add a 6-digit code to payouts', wd.on, wd.toggle] : [KeyRound, 'Withdrawal passcode', '6-digit code on payouts', prefs.wd_pin ?? true, (v) => setPref('wd_pin', v)],
    [BellRing, 'Login alerts', 'Email me on new devices', prefs.sec_email ?? true, (v) => setPref('sec_email', v)],
    LIVE ? [Eye, 'Biometric release approval', rel.busy ? 'Confirming…' : rel.name + ' to release escrow', rel.on, (v) => void rel.toggle(v)] : [Eye, 'Biometric release approval', 'Face ID to release escrow', prefs.bio_release ?? false, (v) => setPref('bio_release', v)],
  ]
  const on = items.filter((x) => x[3]).length
  const label = on >= 4 ? 'Strong' : on >= 3 ? 'Good' : 'Weak'
  return (
    <>
      <div className="rounded-[16px] border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Account security</p><p className={cn('mt-1 font-display text-[22px] font-bold', on >= 4 ? 'text-ink' : on >= 3 ? 'text-amber' : 'text-red')}>{label}</p></div>
          <span className="flex items-center gap-1.5 rounded-full bg-green/15 px-2.5 py-1 text-xs font-semibold text-green"><CircleCheck className="size-3.5" />{on} of 5 on</span>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-1.5">{[0, 1, 2, 3, 4].map((i) => <m.span key={i} initial={false} animate={{ backgroundColor: i < on ? 'var(--color-green)' : 'var(--color-surface-3)' }} className="h-1.5 rounded-full" />)}</div>
      </div>
      <Group>
        {items.map(([I, l, s, v, set], i) => (
          <Line key={l} i={i}><I className="size-[18px] text-green" /><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{l}</span><span className="block text-xs text-ink-3">{s}</span></span><Toggle on={v} label={l} onChange={(x) => { set(x); if (!(LIVE && I === ShieldCheck)) toast(x ? `${l} on` : `${l} off`) }} /></Line>
        ))}
        <Line i={items.length}><KeyRound className="size-[18px] text-green" /><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">Transaction PIN</span><span className="block text-xs text-ink-3">{user.pinSet ? 'Set · used for money out' : 'Not set yet'}</span></span><button type="button" onClick={() => setPinOpen(true)} className="text-[13px] font-semibold text-gold">{user.pinSet ? 'Change' : 'Set PIN'}</button></Line>
      </Group>
      <PinSetup mobile open={pinOpen} onClose={() => setPinOpen(false)} />
      {LIVE && <PayoutCodeSheet mobile mode={wd.mode ?? 'on'} open={!!wd.mode} onClose={wd.close} />}
      {LIVE && <TwoFactorSetup mobile open={tfa} onClose={() => setTfa(false)} />}
      <Group title="Active sessions">
        {sessions.map((x, i) => (
          <Line key={x.d} i={i}><x.I className="size-[18px] text-ink-2" /><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{x.d}</span><span className="block text-xs text-ink-3">{x.s}</span></span>
            {x.me ? <span className="text-[13px] font-semibold text-green">Active</span> : <button type="button" onClick={() => { setSessions((ss) => ss.filter((y) => y.d !== x.d)); toast.success('Session revoked', { description: x.d }) }} className="text-[13px] font-semibold text-red">Revoke</button>}
          </Line>
        ))}
      </Group>
    </>
  )
}

function Notifications() {
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const groups: [string, [string, string, string, boolean][]][] = [
    ['Escrow & orders', [['n_open', 'Order opened', 'Someone starts a trade with you', true], ['n_paid', 'Payment marked sent', 'Buyer says they’ve paid', true], ['n_release', 'Escrow released', 'Funds settle to your wallet', true], ['n_expire', 'Order expiring', '5 minutes before auto-cancel', true]]],
    ['Wallet', [['n_dep', 'Deposits', 'Money lands in your wallet', true], ['n_wd', 'Withdrawals', 'Payout status changes', true], ['n_rate', 'Rate alerts', 'Your target price is hit', false]]],
    ['Social', [['comm_push', 'Community posts', 'New posts in joined desks', false], ['live_push', 'Live rooms', 'A room you follow goes live', true]]],
  ]
  const push = prefs.push ?? true
  return (
    <>
      <div className="flex items-center gap-3 rounded-[16px] border border-line bg-surface p-4">
        <span className="grid size-10 place-items-center rounded-[10px] bg-gold/15 text-gold"><Bell className="size-[18px]" /></span>
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Push notifications</span><span className="block text-xs text-ink-3">{push ? 'Allowed for this device' : 'Off — you’ll only get email'}</span></span>
        <Toggle on={push} label="Push notifications" onChange={(v) => setPref('push', v)} />
      </div>
      <div className={cn('transition-opacity', !push && 'pointer-events-none opacity-40')}>
        {groups.map(([g, rows]) => (
          <Group key={g} title={g}>
            {rows.map(([k, l, s, d], i) => <Line key={k} i={i}><span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{l}</span><span className="block text-xs text-ink-3">{s}</span></span><Toggle on={prefs[k] ?? d} label={l} onChange={(v) => setPref(k, v)} /></Line>)}
          </Group>
        ))}
      </div>
    </>
  )
}

function Account() {
  const user = useApp((s) => s.user)
  const setUser = useApp((s) => s.setUser)
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone, handle: user.handle })
  const dirty = Object.entries(f).some(([k, v]) => v !== user[k as keyof typeof f])
  return (
    <>
      <div className="flex flex-col items-center py-2"><Avatar name={f.name || '?'} size={72} /><p className="mt-2 text-xs text-ink-3">Tier {user.tier} · {user.kyc === 'approved' ? 'ID verified' : user.kyc === 'review' ? 'ID in review' : 'ID not verified'}</p></div>
      <div className="mt-3 space-y-3">
        {([['name', 'Full name'], ['handle', 'Username'], ['email', 'Email'], ['phone', 'Phone']] as const).map(([k, l]) => (
          <label key={k} className="block rounded-[14px] border border-line bg-surface px-4 py-2.5 focus-within:border-gold/60">
            <span className="block text-xs text-ink-3">{l}</span>
            <input value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} disabled={k === 'name' && user.kyc === 'approved'} className="w-full bg-transparent text-[15px] font-medium outline-none disabled:text-ink-3" />
          </label>
        ))}
      </div>
      {user.kyc === 'approved' && <p className="mt-2 text-xs text-ink-3">Your legal name is locked after ID verification.</p>}
      <button type="button" disabled={!dirty || !f.name.trim()} onClick={() => { setUser({ ...f, first: f.name.split(' ')[0] ?? f.name }); toast.success('Profile updated') }} className={cn(mBtn.gold, 'mt-5 w-full flex-none')}><Check className="size-[18px]" />Save changes</button>
    </>
  )
}

function Payments() {
  const banks = useApp((s) => s.bankAccounts)
  const addBank = useApp((s) => s.addBank)
  const removeBank = useApp((s) => s.removeBank)
  const [open, setOpen] = useState(false)
  const [bank, setBank] = useState('Access Bank')
  const [num, setNum] = useState('')
  return (
    <>
      <Group title="Bank accounts">
        {banks.map((b, i) => (
          <Line key={b.id} i={i}><Landmark className="size-[18px] text-gold" /><span className="flex-1"><span className="block text-[15px] font-medium">{b.bank} ••••{b.last4}</span><span className="block text-xs text-ink-3">{b.isDefault || i === 0 ? 'Default for payouts' : 'Saved'}</span></span>
            {banks.length > 1 && <button type="button" aria-label={`Remove ${b.bank}`} onClick={() => { removeBank(b.id); toast('Bank removed') }} className="grid size-8 place-items-center text-ink-3"><Trash2 className="size-4" /></button>}</Line>
        ))}
      </Group>
      <button type="button" onClick={() => setOpen(true)} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-dashed border-line-strong text-sm font-semibold text-gold"><Plus className="size-4" />Add bank account</button>
      <MSheet open={open} onClose={() => setOpen(false)} title="Add bank account">
        {LIVE ? <LiveAddBank onDone={() => setOpen(false)} /> : (<>
        <div className="grid grid-cols-2 gap-2">{['Access Bank', 'GTBank', 'Zenith Bank', 'Kuda', 'Opay', 'UBA'].map((b) => <button key={b} type="button" onClick={() => setBank(b)} className={cn('h-11 rounded-[12px] border text-sm font-medium', bank === b ? 'border-gold bg-gold/10 text-gold' : 'border-line bg-surface-2')}>{b}</button>)}</div>
        <input inputMode="numeric" value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit account number" className="mt-3 h-12 w-full rounded-[12px] border border-line bg-surface-2 px-4 font-mono outline-none focus:border-gold/60" />
        <button type="button" disabled={num.length !== 10} onClick={() => { addBank(bank, num.slice(-4)); setOpen(false); setNum(''); toast.success('Bank account added', { description: `${bank} ••••${num.slice(-4)}` }) }} className={cn(mBtn.gold, 'mt-4 w-full flex-none')}>Add account</button>
      </>)}
      </MSheet>
    </>
  )
}

function Limits() {
  const nav = useNavigate()
  const tier = useApp((s) => s.user.tier)
  const tiers = [[1, '₦500,000', '₦2,000,000', 'Buy only'], [2, '₦5,000,000', '₦50,000,000', 'Buy & sell, create offers'], [3, 'Unlimited', 'Unlimited', 'Merchant tools, API access']] as const
  return (
    <>
      {tiers.map(([t, d, mo, f]) => (
        <div key={t} className={cn('mt-3 rounded-[16px] border p-4 first:mt-0', t === tier ? 'border-gold/60 bg-gold/[0.05]' : 'border-line bg-surface')}>
          <div className="flex items-center justify-between"><p className="font-display text-[16px] font-bold">Tier {t}</p>{t === tier ? <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold">Current</span> : t < tier ? <CircleCheck className="size-4 text-green" /> : null}</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs"><div><p className="text-ink-3">Daily</p><p className="mt-0.5 text-sm font-semibold">{d}</p></div><div><p className="text-ink-3">Monthly</p><p className="mt-0.5 text-sm font-semibold">{mo}</p></div></div>
          <p className="mt-2 text-xs text-ink-3">{f}</p>
        </div>
      ))}
      {tier < 3 && <button type="button" onClick={() => nav('/verification')} className={cn(mBtn.gold, 'mt-5 w-full flex-none')}>Upgrade to Tier {tier + 1}</button>}
    </>
  )
}

function Appearance() {
  const { theme, accent, reduceMotion, setAppearance } = useApp()
  const acc = { gold: '#d5ad62', green: '#24c78a', blue: '#4a8cff', violet: '#9b7bff' } as const
  return (
    <>
      <Group title="Theme">
        {(['dark', 'dim', 'light', 'system'] as const).map((t, i) => <button key={t} type="button" onClick={() => setAppearance({ theme: t })} className={cn('flex w-full items-center py-3.5 text-left text-[15px] font-medium capitalize', i > 0 && 'border-t border-line')}>{t}{theme === t && <Check className="ml-auto size-4 text-gold" />}</button>)}
      </Group>
      <Group title="Accent">
        <div className="flex gap-3 py-4">{(Object.keys(acc) as (keyof typeof acc)[]).map((a) => <button key={a} type="button" aria-label={a} onClick={() => setAppearance({ accent: a })} className={cn('grid size-10 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-surface', accent === a ? 'ring-white/80' : 'ring-transparent')} style={{ background: acc[a] }}>{accent === a && <Check className="size-4 text-black" />}</button>)}</div>
      </Group>
      <Group title="Display">
        <Line i={0}><span className="flex-1 text-[15px] font-medium">Reduce motion</span><Toggle on={reduceMotion} label="Reduce motion" onChange={(v) => setAppearance({ reduceMotion: v })} /></Line>
      </Group>
    </>
  )
}

function Language() {
  const [lang, setLang] = useState('English')
  const [cur, setCur] = useState('NGN')
  return (
    <>
      <Group title="Language">{['English', 'Pidgin', 'Yorùbá', 'Hausa', 'Igbo', 'Français'].map((l, i) => <button key={l} type="button" onClick={() => { setLang(l); if (l !== 'English') toast('Translation coming soon', { description: `${l} is in preview.` }) }} className={cn('flex w-full items-center py-3.5 text-left text-[15px] font-medium', i > 0 && 'border-t border-line')}>{l}{lang === l && <Check className="ml-auto size-4 text-gold" />}</button>)}</Group>
      <Group title="Display currency">{['NGN', 'USD', 'GHS', 'KES'].map((c, i) => <button key={c} type="button" onClick={() => setCur(c)} className={cn('flex w-full items-center py-3.5 text-left text-[15px] font-medium', i > 0 && 'border-t border-line')}>{c}{cur === c && <Check className="ml-auto size-4 text-gold" />}</button>)}</Group>
    </>
  )
}

function Docs({ terms }: { terms: boolean }) {
  const wallet = useApp((s) => s.wallet)
  const docs = terms
    ? ['Terms of service', 'Privacy policy', 'Escrow protection policy', 'P2P trading rules', 'Dispute resolution policy']
    : ['December 2026 statement', 'November 2026 statement', 'October 2026 statement', 'Tax summary 2026', 'Account confirmation letter']
  return (
    <Group>
      {docs.map((d, i) => (
        <button key={d} type="button" onClick={() => downloadText(`${d.toLowerCase().replace(/\s+/g, '-')}.txt`, `BLACKSTREET — ${d.toUpperCase()} (SIMULATED)\n\nAvailable balance: ${ngn(wallet.available)}\nGenerated ${new Date().toUTCString()}`)} className={cn('flex w-full items-center gap-3 py-3.5 text-left', i > 0 && 'border-t border-line')}>
          <FileText className="size-[18px] text-ink-2" /><span className="flex-1 text-[15px] font-medium">{d}</span><Download className="size-4 text-ink-3" />
        </button>
      ))}
    </Group>
  )
}

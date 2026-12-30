import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { toast } from 'sonner'
import { Check, IdCard, Landmark, Wallet, ArrowRight, ScanFace, LockKeyhole, ChevronRight, ShieldCheck, Users, Radio } from 'lucide-react'
import { MBottomAction, MSheet } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { AuthScreen, AuthHead, PinPad } from '@/m/auth/shared'
import { useApp } from '@/store/app'
import { cn } from '@/lib/utils'
import { Progress } from './ChooseFocus'
import { LIVE, SPARK } from '@/lib/env'
import { LiveAddBank } from '@/components/live/AddBank'

const BANKS = ['GTBank', 'Access Bank', 'Zenith Bank', 'First Bank', 'Kuda Bank', 'Opay']

/** Onboarding · step 2 — passcode (M26.7) then the setup checklist */
export default function SetupAccount() {
  const pinSet = useApp((s) => s.user.pinSet)
  const [phase, setPhase] = useState<'pin' | 'list'>(pinSet ? 'list' : 'pin')
  return phase === 'pin' ? <Passcode onDone={() => setPhase('list')} /> : <Checklist />
}

/** M26.7 — Create a passcode (enter, then confirm) */
export function Passcode({ onDone }: { onDone: () => void }) {
  const setPin = useApp((s) => s.setPin)
  const setPref = useApp((s) => s.setPref)
  const nav = useNavigate()
  const [first, setFirst] = useState<string | null>(null)
  const [pin, setPinVal] = useState('')
  const [err, setErr] = useState(false)
  const [face, setFace] = useState(true)
  const N = LIVE ? 4 : 6

  const key = (k: string) => {
    if (k === '.') return
    if (k === 'del') return setPinVal((p) => p.slice(0, -1))
    setPinVal((p) => (p.length < N ? p + k : p))
  }
  useEffect(() => {
    if (pin.length < N) return
    const t = setTimeout(() => {
      if (!first) { setFirst(pin); setPinVal(''); return }
      if (pin !== first) { setErr(true); setTimeout(() => { setErr(false); setPinVal(''); setFirst(null) }, 600); toast.error('Passcodes didn’t match', { description: 'Start again.' }); return }
      if (SPARK) {
        setPref('faceid', face)
        toast('Transaction PIN comes with payments', { description: 'We’ll ask you to set it when deposits open.' })
        onDone()
        return
      }
      if (LIVE) {
        void import('@/lib/api').then(async ({ accountApi, errMsg }) => {
          try {
            await accountApi.setPin({ pin })
            useApp.setState((s) => ({ user: { ...s.user, pinSet: true } }))
            setPref('faceid', face)
            toast.success('Transaction PIN created', { description: 'You’ll enter it for withdrawals, transfers and bills.' })
            onDone()
          } catch (e) { toast.error('Could not save PIN', { description: errMsg(e) }); setPinVal(''); setFirst(null) }
        })
        return
      }
      setPin()
      setPref('faceid', face)
      toast.success('Passcode created', { description: face ? 'Face ID will unlock the app too.' : 'Use it to unlock the app and authorise releases.' })
      onDone()
    }, 180)
    return () => clearTimeout(t)
  }, [pin]) // eslint-disable-line

  return (
    <AuthScreen className="flex flex-col">
      <AuthHead back={first ? () => { setFirst(null); setPinVal('') } : () => nav(-1)} />
      {/* Title block and keypad sit together in the middle of the screen */}
      <div className="flex flex-1 flex-col justify-center gap-[6vh] pb-[max(28px,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center text-center">
      <m.h1 key={first ? 'c' : 'n'} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display text-[26px] font-extrabold tracking-[-0.03em]">{first ? (LIVE ? 'Confirm your PIN' : 'Confirm your passcode') : LIVE ? 'Create a transaction PIN' : 'Create a passcode'}</m.h1>
      <p className="mt-1.5 text-[14.5px] text-ink-3">{LIVE ? 'Four digits to authorise withdrawals, transfers and bills.' : 'Six digits to unlock the app and authorise releases.'}</p>
      <m.div className="mt-7 flex justify-center gap-4" animate={err ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}>
        {Array.from({ length: N }).map((_, i) => (
          <m.span key={i} animate={{ scale: i === pin.length - 1 ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.2 }}
            className={cn('size-3.5 rounded-full border-[1.5px] transition-colors', err ? 'border-red bg-red' : i < pin.length ? 'border-gold bg-gold' : 'border-line-strong')} />
        ))}
      </m.div>
      <button type="button" onClick={() => setFace(!face)} className={cn('mx-auto mt-6 inline-flex items-center gap-2 text-[13.5px] font-medium transition-colors', face ? 'text-gold' : 'text-ink-3')}>
        <ScanFace className="size-4" />{face ? 'Enable Face ID after setup' : 'Face ID off — tap to enable'}
      </button>
      </div>
      <PinPad onKey={key} />
      </div>
    </AuthScreen>
  )
}

function Checklist() {
  const user = useApp((s) => s.user)
  const prefs = useApp((s) => s.prefs)
  const setPref = useApp((s) => s.setPref)
  const addBank = useApp((s) => s.addBank)
  const setOnboarded = useApp((s) => s.setOnboarded)
  const nav = useNavigate()
  const [bankOpen, setBankOpen] = useState(false)
  const [bank, setBank] = useState(BANKS[0]!)
  const [acct, setAcct] = useState('')

  const steps = [
    { id: 'email', icon: Check, title: 'Confirm your email', sub: user.email, done: true },
    { id: 'pin', icon: LockKeyhole, title: 'Create a passcode', sub: 'Unlocks the app and authorises releases', done: user.pinSet },
    { id: 'kyc', icon: IdCard, title: 'Verify your identity', sub: 'Tier 2 unlocks ₦5m daily P2P', done: user.kyc === 'approved', go: () => { setOnboarded(); nav('/verification') } },
    { id: 'payout', icon: Landmark, title: 'Add a payout account', sub: 'Where naira lands when you sell', done: !!prefs.setup_payout, go: () => setBankOpen(true) },
    { id: 'fund', icon: Wallet, title: 'Fund your wallet', sub: LIVE ? 'Coming soon' : 'Simulated deposit', done: !!prefs.setup_fund, go: () => { setPref('setup_fund', true); setOnboarded(); nav('/wallet/deposit') } },
  ]
  const done = steps.filter((s) => s.done).length
  const firstOpen = steps.find((s) => !s.done)?.id

  return (
    <AuthScreen>
      <AuthHead back={false} title={`You’re in, ${user.first}.`} sub="A few short steps unlock your wallet, P2P limits and agent requests." />
      <Progress step={2} />
      <div className="mt-5 rounded-[14px] border border-line bg-surface px-4 py-3.5">
        <div className="flex justify-between text-[13px]"><span className="text-ink-2">Setup progress</span><span className="font-semibold text-gold">{done} of {steps.length}</span></div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <m.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${(done / steps.length) * 100}%` }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
        </div>
      </div>
      <div className="mt-3 space-y-2.5">
        {steps.map((s, k) => {
          const active = s.id === firstOpen
          return (
            <m.button key={s.id} type="button" disabled={s.done || !s.go} onClick={s.go} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05 }}
              className={cn('flex w-full items-center gap-3.5 rounded-[14px] border px-4 py-3.5 text-left transition-colors', active ? 'border-gold/70 bg-gold/[0.05]' : 'border-line bg-surface')}>
              <span className={cn('grid size-10 shrink-0 place-items-center rounded-[11px]', s.done ? 'bg-green/12 text-green' : active ? 'bg-gold/12 text-gold' : 'bg-surface-2 text-ink-3')}>
                {s.done ? <Check className="size-[18px]" strokeWidth={2.4} /> : <s.icon className="size-[18px]" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block font-display text-[15px] font-semibold', s.done && 'text-ink-2')}>{s.title}</span>
                <span className="block truncate text-[12.5px] text-ink-3">{s.sub}</span>
              </span>
              {s.done ? <span className="text-xs font-semibold text-green">Done</span> : <ChevronRight className="size-[18px] text-ink-3" />}
            </m.button>
          )
        })}
      </div>

      <p className="mt-7 text-[11px] font-semibold tracking-[0.14em] text-ink-3">EXPLORE WHILE YOU WAIT</p>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {[
          { icon: ShieldCheck, c: 'text-green bg-green/12', t: 'P2P offers', to: '/p2p' },
          { icon: Users, c: 'text-blue bg-blue/12', t: 'Agents', to: '/agents' },
          { icon: Radio, c: 'text-gold bg-gold/12', t: 'Communities', to: '/communities' },
        ].map((x) => (
          <button key={x.t} type="button" onClick={() => { setOnboarded(); nav(x.to) }} className="rounded-[14px] border border-line bg-surface p-3 text-left active:scale-[0.98] transition-transform">
            <span className={cn('grid size-8 place-items-center rounded-[9px]', x.c)}><x.icon className="size-4" /></span>
            <span className="mt-3 block text-[13px] font-semibold">{x.t}</span>
          </button>
        ))}
      </div>

      <MBottomAction>
        <button type="button" className={mBtn.gold} onClick={() => { setOnboarded(); nav('/home') }}><ArrowRight className="size-[18px]" />Go to my dashboard</button>
      </MBottomAction>

      <MSheet open={bankOpen} onClose={() => setBankOpen(false)} title="Add a payout account">
        {LIVE ? <LiveAddBank onDone={() => { setPref('setup_payout', true); setBankOpen(false) }} /> : (<>
        <p className="text-sm text-ink-3">It must be in your own name — {user.name}.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {BANKS.map((b) => (
            <button key={b} type="button" onClick={() => setBank(b)} className={cn('h-9 rounded-full border px-3.5 text-[13px] font-medium', bank === b ? 'border-gold bg-gold/10 text-gold' : 'border-line-strong text-ink-2')}>{b}</button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-[13px] text-ink-2">Account number</span>
          <input inputMode="numeric" maxLength={10} placeholder="10-digit NUBAN" value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, ''))}
            className="h-[46px] w-full rounded-[12px] border border-line-strong bg-surface px-3.5 text-[15px] tracking-wider outline-none focus:border-gold" />
          <span className={cn('mt-1.5 block text-xs', acct.length === 10 ? 'text-green' : 'text-ink-3')}>{acct.length === 10 ? `Name matched: ${user.name.toUpperCase()}` : 'We’ll check the name matches your profile.'}</span>
        </label>
        <button type="button" disabled={acct.length !== 10} className={mBtn.gold + ' mt-5 w-full'}
          onClick={() => { addBank(bank, acct.slice(-4)); setPref('setup_payout', true); setBankOpen(false); setAcct(''); toast.success('Payout account added', { description: `${bank} ••••${acct.slice(-4)}` }) }}>
          <Check className="size-[18px]" />Save account
        </button>
      </>)}
      </MSheet>
    </AuthScreen>
  )
}

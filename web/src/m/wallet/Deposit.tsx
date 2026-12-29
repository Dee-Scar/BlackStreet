import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { CircleHelp, Landmark, CreditCard, Store, CheckCircle2, Copy, Info, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { MBottomAction, MHeader, MIconBtn, MLabel, MSwitch } from '@/components/mobile'
import { cn, copy } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import LiveDeposit from '@/components/live/Deposit'

const methods = [
  { id: 'bank', icon: Landmark, t: 'Bank transfer', s: 'Free · arrives in 1–5 min' },
  { id: 'card', icon: CreditCard, t: 'Debit card', s: '1.4% fee · instant' },
  { id: 'agent', icon: Store, t: 'Cash at agent', s: 'Agent fee applies' },
] as const

const ADDRESS = 'TQ7nB4mXr8a1QWzY3vE6uLk9Pd2'

export default function DepositPage() {
  return LIVE ? <LiveDeposit /> : <MDeposit />
}

function MDeposit() {
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const deposit = useApp((s) => s.deposit)
  const [tab, setTab] = useState<'naira' | 'crypto'>('naira')
  const [method, setMethod] = useState<(typeof methods)[number]['id']>('bank')
  useTitle('Deposit')

  const acct = [
    { l: 'Bank', v: 'Providus Bank' },
    { l: 'Account number', v: '9912 004 881', mono: true },
    { l: 'Account name', v: `BlackStreet / ${user.name.split(' ').map((p, i) => (i === 0 ? p[0] + '.' : p)).join(' ')}` },
  ]

  const simulate = () => {
    const t = deposit(250_000, tab === 'crypto' ? 'USDT (TRC-20)' : method === 'card' ? 'Debit card' : method === 'agent' ? 'Cash at agent' : 'Bank transfer')
    nav(`/wallet/history/${t.id}`)
  }

  return (
    <div>
      <MHeader title="Deposit" back="/wallet" right={<MIconBtn icon={CircleHelp} label="Help" className="border-0 bg-transparent" onClick={() => nav('/messages?t=support')} />} />
      <MSwitch value={tab} onChange={setTab} options={[{ value: 'naira', label: 'Naira' }, { value: 'crypto', label: 'Crypto' }]} />

      <AnimatePresence mode="wait" initial={false}>
        <m.div key={tab} initial={{ opacity: 0, x: tab === 'naira' ? -12 : 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {tab === 'naira' ? (
            <>
              <MLabel className="mt-5">Deposit method</MLabel>
              <div className="space-y-2.5" role="radiogroup">
                {methods.map((mt) => {
                  const on = method === mt.id
                  return (
                    <button key={mt.id} type="button" role="radio" aria-checked={on} onClick={() => setMethod(mt.id)}
                      className={cn('flex w-full items-center gap-3 rounded-[14px] border p-4 text-left transition-colors', on ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface')}>
                      <mt.icon className="size-5 text-gold" />
                      <span className="flex-1"><span className="block text-[15px] font-semibold">{mt.t}</span><span className="block text-xs text-ink-3">{mt.s}</span></span>
                      <span className={cn('grid size-5 place-items-center rounded-full border-2', on ? 'border-gold' : 'border-line-strong')}>{on && <m.span layoutId="dep-radio" className="size-2.5 rounded-full bg-gold" />}</span>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 rounded-[16px] border border-line bg-surface p-4">
                <div className="flex items-center gap-2"><Landmark className="size-4 text-gold" /><span className="flex-1 font-semibold">Your dedicated account</span><span className="inline-flex items-center gap-1 rounded-full bg-green-soft px-2.5 py-1 text-xs font-semibold text-green"><CheckCircle2 className="size-3.5" />Active</span></div>
                <div className="mt-3 divide-y divide-line">
                  {acct.map((r) => (
                    <div key={r.l} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                      <span className="text-ink-3">{r.l}</span>
                      <button type="button" onClick={() => { copy(r.v); toast.success(`${r.l} copied`) }} className={cn('flex min-w-0 items-center gap-2 font-semibold', r.mono && 'font-mono')}>
                        <span className="truncate">{r.v}</span><Copy className="size-3.5 shrink-0 text-gold" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex gap-2.5 rounded-[14px] border border-blue/30 bg-blue-soft p-3.5 text-[13px] text-blue"><Info className="mt-0.5 size-4 shrink-0" />Only send from an account in your own name. Third-party transfers are returned.</div>
            </>
          ) : (
            <>
              <MLabel className="mt-5">Your USDT address · TRON (TRC-20)</MLabel>
              <div className="rounded-[16px] border border-line bg-surface p-4 text-center">
                <div className="mx-auto grid size-40 grid-cols-8 gap-0.5 rounded-[10px] bg-white p-2.5">
                  {Array.from({ length: 64 }, (_, i) => <span key={i} className={cn('rounded-[1px]', (i * 7 + (i >> 3) * 3) % 5 < 2 ? 'bg-black' : 'bg-white')} />)}
                </div>
                <p className="mt-4 break-all font-mono text-[13px]">{ADDRESS}</p>
                <button type="button" onClick={() => { copy(ADDRESS); toast.success('Address copied') }} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Copy className="size-3.5" />Copy address</button>
              </div>
              <div className="mt-4 flex gap-2.5 rounded-[14px] border border-amber/30 bg-amber-soft p-3.5 text-[13px] text-amber"><TriangleAlert className="mt-0.5 size-4 shrink-0" />Send only USDT on TRC-20. Other assets or networks will be lost. This address is simulated.</div>
            </>
          )}
        </m.div>
      </AnimatePresence>

      <MBottomAction>
        <button type="button" className="flex h-[54px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-gold font-display text-[16px] font-semibold text-on-gold active:scale-[0.98] transition-transform"
          onClick={() => {
            copy(tab === 'crypto' ? ADDRESS : acct.map((r) => `${r.l}: ${r.v}`).join('\n'))
            toast.success(tab === 'crypto' ? 'Address copied' : 'Account details copied', { description: 'Prototype: no real money moves.', action: { label: 'Simulate ₦250k', onClick: simulate } })
          }}>
          <Copy className="size-[18px]" />{tab === 'crypto' ? 'Copy address' : 'Copy account details'}
        </button>
      </MBottomAction>
    </div>
  )
}

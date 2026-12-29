import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pencil, MessageSquare, ScanFace, ArrowRight, Search } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { Avatar } from '@/components/ui'
import { MAmount, MBottomAction, MHeader, MLabel, MSheet, MSwitch } from '@/components/mobile'
import { Verified } from '@/components/ui'
import { directory } from '@/data/people'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import LiveTransfer from '@/components/live/Transfer'

export default function TransferPage() {
  return LIVE ? <LiveTransfer /> : <MTransfer />
}

function MTransfer() {
  const nav = useNavigate()
  const w = useApp((s) => s.wallet)
  const transfer = useApp((s) => s.transfer)
  const [type, setType] = useState<'user' | 'pots'>('user')
  const [to, setTo] = useState(directory[0]!)
  const [pick, setPick] = useState(false)
  const [q, setQ] = useState('')
  const [amt, setAmt] = useState('120,000')
  const [note, setNote] = useState('Rent contribution for December')
  const [busy, setBusy] = useState(false)
  useTitle('Transfer')

  const n = parseAmount(amt)
  const err = n <= 0 ? 'Enter an amount' : n > w.available ? 'More than your available balance' : ''
  const results = useMemo(() => { const t = q.trim().toLowerCase().replace(/^@/, ''); return directory.filter((d) => !t || d.handle.slice(1).includes(t) || d.name.toLowerCase().includes(t)) }, [q])
  const who = type === 'user' ? to : { name: 'USDT pot', handle: 'your wallet', verified: true }

  const send = async () => {
    setBusy(true)
    const face = toast.loading('Checking Face ID…')
    await sleep(1100)
    toast.dismiss(face)
    const t = transfer(n, who.name, who.handle)
    setBusy(false)
    toast.success(`Sent ${ngn(n, 0)} to ${who.name}`)
    nav(`/wallet/history/${t.id}`)
  }

  return (
    <div>
      <MHeader title="Transfer" back="/wallet" />
      <MSwitch value={type} onChange={setType} options={[{ value: 'user', label: 'To a user' }, { value: 'pots', label: 'Between pots' }]} />

      <div className="mt-4 rounded-[16px] border border-line bg-surface p-4">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">{type === 'user' ? 'RECIPIENT' : 'MOVE TO'}</p>
        <div className="mt-3 flex items-center gap-3">
          <Avatar name={who.name} size={42} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-semibold"><span className="truncate">{who.name}</span>{who.verified && <Verified compact />}</p>
            <p className="truncate text-xs text-ink-3">{type === 'user' ? `${to.handle} · since ${to.since}` : 'NGN → USDT at the live rate'}</p>
          </div>
          {type === 'user' && <button type="button" aria-label="Change recipient" onClick={() => { setQ(''); setPick(true) }} className="grid size-9 place-items-center rounded-full text-ink-2 active:bg-surface-2"><Pencil className="size-4" /></button>}
        </div>
      </div>

      <MAmount className="mt-3" label="Sending" value={amt} onChange={(v) => setAmt(formatInputAmount(v))}
        hint={err && n > 0 ? <span className="text-red">{err}</span> : <span className="font-semibold text-green">Instant · no fee between BlackStreet wallets</span>} />

      <MLabel className="mt-5">Note (optional)</MLabel>
      <label className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3.5 focus-within:border-gold/70">
        <MessageSquare className="size-[18px] shrink-0 text-ink-3" />
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What’s it for?" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>

      <MBottomAction className="flex-col">
        <div className="w-full">
          <p className="mb-3 flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3.5 py-2.5 text-xs text-ink-3"><ScanFace className="size-4" />Face ID required to authorise this transfer</p>
          <button type="button" disabled={!!err || busy} onClick={send}
            className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-gold font-display text-[16px] font-semibold text-on-gold transition-transform active:scale-[0.98] disabled:opacity-40">
            <ArrowRight className="size-[18px]" />Send {ngn(n, 0)}
          </button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-12" />

      <MSheet open={pick} onClose={() => setPick(false)} title="Send to">
        <label className="mb-3 flex items-center gap-2.5 rounded-[12px] border border-line bg-surface-2 px-3.5 py-3">
          <Search className="size-4 text-ink-3" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or @username" className="flex-1 bg-transparent outline-none placeholder:text-ink-3" />
        </label>
        <div className="space-y-1">
          {results.map((d) => (
            <button key={d.handle} type="button" onClick={() => { setTo(d); setPick(false) }} className={cn('flex w-full items-center gap-3 rounded-[12px] p-2.5 text-left', d.handle === to.handle && 'bg-gold/[0.08]')}>
              <Avatar name={d.name} size={38} /><span className="flex-1"><span className="flex items-center gap-1.5 font-semibold">{d.name}{d.verified && <Verified compact />}</span><span className="text-xs text-ink-3">{d.handle}</span></span>
            </button>
          ))}
          {results.length === 0 && <p className="py-6 text-center text-sm text-ink-3">No BlackStreet user matches “{q}”.</p>}
        </div>
      </MSheet>
    </div>
  )
}

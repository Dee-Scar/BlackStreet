import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { AtSign, ArrowRight, Loader2, Lock, MessageSquare, CircleCheck, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { MHeader, MSheet } from '@/components/mobile'
import { Avatar, Modal, OtpInput } from '@/components/ui'
import { BigAmount, Presets } from '@/m/bills/shared'
import { ngn } from '@/lib/utils'
import { liveErr, withPin } from '@/lib/liveMoney'

type Who = { uid: string; name: string; handle: string; avatar: string | null }

/** Live wallet-to-wallet transfer by @handle. Instant, free, PIN-confirmed, settled atomically on the server. */
export default function LiveTransfer({ desktop }: { desktop?: boolean }) {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const me = useApp((s) => s.user)
  const available = useApp((s) => s.wallet.available)
  const [q, setQ] = useState(params.get('to') ?? '')
  const [who, setWho] = useState<Who | null>(null)
  const [looking, setLooking] = useState(false)
  const [amount, setAmount] = useState(5000)
  const [note, setNote] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  useTitle('Transfer', 'Send naira to any BlackStreet user instantly')

  useEffect(() => {
    const h = q.trim().toLowerCase().replace(/^@/, '')
    setWho(null)
    if (h.length < 3 || '@' + h === me.handle) return
    setLooking(true)
    let off = false
    const t = setTimeout(async () => {
      const { walletApi } = await import('@/lib/api')
      const r = await walletApi.lookupHandle(h).catch(() => null)
      if (!off) { setWho(r); setLooking(false) }
    }, 350)
    return () => { off = true; clearTimeout(t); setLooking(false) }
  }, [q, me.handle])

  const handleTyped = q.trim().replace(/^@/, '').length >= 3
  const self = '@' + q.trim().toLowerCase().replace(/^@/, '') === me.handle
  const err = !who ? '' : amount < 50 ? 'Minimum is ₦50' : amount > available ? 'More than your available balance' : ''

  const send = async () => {
    if (!who) return
    setBusy(true)
    try {
      const { walletApi } = await import('@/lib/api')
      const r = await withPin(pin, (p) => walletApi.transfer({ amount, handle: who.handle, note: note.trim() || undefined, pin: p }))
      setConfirm(false)
      toast.success(`Sent ${ngn(amount, 0)} to ${who.name}`)
      nav(`/wallet/history/${r.reference}`)
    } catch (e) {
      toast.error('Transfer failed', { description: await liveErr(e) })
      setPin('')
    }
    setBusy(false)
  }

  const pinBody = (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><Lock className="size-5" /></span>
      <h3 className="mt-3 font-display text-lg font-bold">Send {ngn(amount, 0)}</h3>
      <p className="mt-1 text-[13px] text-ink-2">to {who?.name} ({who?.handle}). {me.pinSet ? 'Enter your 4-digit PIN.' : 'Create a 4-digit transaction PIN — you’ll use it for every payment.'}</p>
      <div className="mt-5 flex justify-center"><OtpInput length={4} value={pin} onChange={setPin} mask autoFocus size={52} /></div>
      <button type="button" disabled={pin.length < 4 || busy} onClick={send}
        className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-gold font-display font-semibold text-on-gold disabled:opacity-40">
        {busy && <Loader2 className="size-4 animate-spin" />}{busy ? 'Sending…' : 'Send now'}
      </button>
    </div>
  )

  const body = (
    <>
      <p className="mb-2 text-[13px] text-ink-2">Recipient</p>
      <label className="flex h-12 items-center gap-3 rounded-[14px] border border-line-strong bg-surface px-3.5 focus-within:border-gold">
        <AtSign className="size-[18px] text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ink-3" />
        {looking && <Loader2 className="size-4 animate-spin text-ink-3" />}
      </label>
      <AnimatePresence mode="wait" initial={false}>
        {who ? (
          <m.div key={who.uid} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mt-3 flex items-center gap-3 rounded-[14px] border border-green/40 bg-green/[0.06] p-3.5">
            <Avatar name={who.name} src={who.avatar ?? undefined} size={40} />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{who.name}</p><p className="text-xs text-ink-3">{who.handle}</p></div>
            <CircleCheck className="size-5 text-green" />
          </m.div>
        ) : handleTyped && !looking ? (
          <m.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 flex items-center gap-2 text-[13px] text-ink-3">
            <UserX className="size-4" />{self ? 'That’s you — choose someone else.' : 'No BlackStreet user has that username.'}
          </m.p>
        ) : null}
      </AnimatePresence>

      <p className="mt-6 mb-2 text-[13px] text-ink-2">Amount</p>
      <BigAmount value={amount} onChange={setAmount} />
      <p className={`mt-2 text-xs ${err ? 'text-red' : 'text-ink-3'}`}>{err || <>Available {ngn(available)} · instant, no fee</>}</p>
      <Presets values={[1000, 5000, 20000, 50000]} value={amount} onPick={setAmount} />

      <p className="mt-6 mb-2 text-[13px] text-ink-2">Note (optional)</p>
      <label className="flex h-12 items-center gap-3 rounded-[14px] border border-line-strong bg-surface px-3.5 focus-within:border-gold">
        <MessageSquare className="size-[18px] text-ink-3" />
        <input value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder="What’s it for?" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>

      <button type="button" disabled={!who || !!err} onClick={() => { setPin(''); setConfirm(true) }}
        className="mt-7 flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] bg-gold font-display text-[16px] font-semibold text-on-gold transition-transform active:scale-[0.98] disabled:opacity-40">
        <ArrowRight className="size-[18px]" />Send {ngn(amount, 0)}
      </button>
    </>
  )

  if (desktop) {
    return (
      <div className="mx-auto max-w-[560px]">
        <div className="card p-7">{body}</div>
        <Modal open={confirm} onClose={() => setConfirm(false)} width={420}>{pinBody}</Modal>
      </div>
    )
  }
  return (
    <div>
      <MHeader title="Transfer" back="/wallet" />
      <div className="mt-2">{body}</div>
      <MSheet open={confirm} onClose={() => setConfirm(false)}>{pinBody}</MSheet>
    </div>
  )
}

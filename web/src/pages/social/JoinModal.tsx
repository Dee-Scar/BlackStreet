import { useState } from 'react'
import { Lock, Wallet, Check, Users } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { Button, Modal, Row } from '@/components/ui'
import { ngn, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'

/** Subscribe-from-wallet dialog used by paid communities and paid live rooms */
export function JoinPaidModal({ open, onClose, name, price, onJoined, kind = 'community', members }: { open: boolean; onClose: () => void; name: string; price: number; onJoined: () => void; kind?: 'community' | 'room'; members?: number }) {
  const available = useApp((s) => s.wallet.available)
  const adjust = useApp((s) => s.adjustWallet)
  const [busy, setBusy] = useState(false)
  const short = available < price
  const pay = async () => {
    if (LIVE) { toast('Paid memberships are coming soon', { description: 'Free communities are open to join now.' }); onClose(); return }
    setBusy(true); await sleep(1000)
    const id = 'BS-SUB-' + Math.floor(Math.random() * 90000 + 10000)
    adjust({ available: -price }, { id, kind: 'sub', title: kind === 'room' ? `${name} · live access` : `${name} subscription`, sub: kind === 'room' ? 'Paid group · monthly' : 'Community · monthly', amount: -price, status: 'completed' },
      { kind: 'community', title: `Welcome to ${name}`, body: `${ngn(price, 0)} paid from your wallet. Renews monthly — cancel any time in Settings.` })
    setBusy(false); onJoined(); onClose()
    toast.success(`You joined ${name}`, { description: `${ngn(price, 0)} paid from your wallet` })
  }
  return (
    <Modal open={open} onClose={() => !busy && onClose()}>
      <span className="grid size-12 place-items-center rounded-[12px] bg-gold-soft text-gold"><Lock className="size-5" /></span>
      <h3 className="mt-4 font-display text-[22px] font-bold">Join {name}</h3>
      <p className="mt-1.5 text-sm text-ink-2">{kind === 'room' ? 'This live room belongs to a paid group. Joining the group unlocks this room and every future session.' : 'Paid communities are billed monthly from your BlackStreet wallet.'}</p>
      <div className="mt-5 rounded-[12px] border border-line bg-surface-2 px-4 py-1">
        <Row label="Monthly price" value={ngn(price, 0)} valueClass="text-gold" />
        {members !== undefined && <Row label="Members" value={<span className="flex items-center gap-1.5"><Users className="size-3.5" />{members.toLocaleString()}</span>} />}
        <Row label="Pay from" value={<span className="flex items-center gap-1.5"><Wallet className="size-3.5" />NGN wallet · {ngn(available)}</span>} valueClass={short ? 'text-red' : ''} />
        <Row label="Renews" value="Monthly · cancel any time" />
      </div>
      {short && <p className="mt-3 text-xs text-red">Your available balance is too low. Fund your wallet first.</p>}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onClose} disabled={busy}>Not now</Button>
        {short ? <Button to="/wallet/deposit">Fund wallet</Button> : <Button icon={Check} loading={busy} onClick={pay}>Pay {ngn(price, 0)}</Button>}
      </div>
    </Modal>
  )
}

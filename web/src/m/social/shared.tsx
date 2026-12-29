import { useState } from 'react'
import { Check, Loader2, Lock, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { MSheet } from '@/components/mobile'
import { cn, ngn, sleep } from '@/lib/utils'
import { mBtn } from '@/m/p2p/shared'
import { LIVE } from '@/lib/env'

/** Mobile version of the paid-join flow: charges the NGN wallet, then calls onJoined. */
export function MJoinSheet({ open, onClose, name, price, onJoined, kind = 'community', perks }: { open: boolean; onClose: () => void; name: string; price: number; onJoined: () => void; kind?: 'community' | 'room'; perks?: string[] }) {
  const available = useApp((s) => s.wallet.available)
  const adjust = useApp((s) => s.adjustWallet)
  const [busy, setBusy] = useState(false)
  const short = available < price
  const pay = async () => {
    if (LIVE) { toast('Paid memberships are coming soon', { description: 'Free communities are open to join now.' }); onClose(); return }
    setBusy(true); await sleep(900)
    const id = 'BS-SUB-' + Math.floor(Math.random() * 90000 + 10000)
    adjust({ available: -price }, { id, kind: 'sub', title: kind === 'room' ? `${name} · live access` : `${name} subscription`, sub: kind === 'room' ? 'Paid group · monthly' : 'Community · monthly', amount: -price, status: 'completed' },
      { kind: 'community', title: `Welcome to ${name}`, body: `${ngn(price, 0)} paid from your wallet. Renews monthly — cancel any time in Settings.` })
    setBusy(false); onJoined(); onClose()
    toast.success(`You joined ${name}`, { description: `${ngn(price, 0)} paid from your wallet` })
  }
  return (
    <MSheet open={open} onClose={() => !busy && onClose()} title={`Join ${name}`}>
      <div className="rounded-[16px] border border-gold/50 bg-gold/[0.05] p-4">
        <div className="flex items-start justify-between"><div><p className="font-semibold">Membership</p><p className="text-xs text-ink-3">Cancel any time</p></div><div className="text-right"><p className="font-display text-[22px] font-bold text-gold">{ngn(price, 0)}</p><p className="text-[11px] text-ink-3">per month</p></div></div>
        <ul className="mt-3 space-y-2 border-t border-line pt-3 text-[13px] text-ink-2">
          {(perks ?? ['Every live room and replay', 'Members-only feed and rate sheets', 'Priority dispute support']).map((p) => <li key={p} className="flex gap-2"><Check className="size-4 shrink-0 text-gold" />{p}</li>)}
        </ul>
      </div>
      <p className={cn('mt-3 flex items-center gap-1.5 text-xs', short ? 'text-red' : 'text-ink-3')}><Wallet className="size-3.5" />NGN wallet · {ngn(available)}{short && ' — top up first'}</p>
      <button type="button" disabled={busy || short} onClick={pay} className={cn(mBtn.gold, 'mt-4 w-full flex-none')}>{busy ? <Loader2 className="size-[18px] animate-spin" /> : <Lock className="size-[18px]" />}{busy ? 'Paying…' : `Pay ${ngn(price, 0)}`}</button>
    </MSheet>
  )
}

/** Square initials tile used for communities and rooms. */
export const GroupTile = ({ name, size = 44, color }: { name: string; size?: number; color?: string }) => (
  <span className="grid shrink-0 place-items-center rounded-[12px] font-display font-bold text-gold" style={{ width: size, height: size, fontSize: size * 0.32, background: color ?? 'var(--color-surface-3)' }}>
    {name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')}
  </span>
)

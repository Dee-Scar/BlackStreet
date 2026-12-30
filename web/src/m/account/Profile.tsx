import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ThemeToggle } from '@/components/theme'
import { ChevronRight, Gift, LifeBuoy, LogOut, Settings, ShieldCheck, Store, TrendingUp, Users, BadgeCheck, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Verified } from '@/components/ui'
import { NumberTicker } from '@/components/fx'
import { MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { cn, copy } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { mBtn } from '@/m/p2p/shared'

export default function MProfile() {
  useTitle('Profile')
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const orders = useApp((s) => s.orders)
  const myOffers = useApp((s) => s.myOffers)
  const joined = useApp((s) => s.joined.filter((j) => !j.startsWith('room:')).length)
  const disputes = useApp((s) => s.disputes.length)
  const logout = useApp((s) => s.logout)
  const [out, setOut] = useState(false)
  const done = orders.filter((o) => o.status === 'completed').length
  const closed = orders.filter((o) => ['completed', 'cancelled', 'refunded'].includes(o.status)).length
  const completion = closed ? Math.round((done / closed) * 1000) / 10 : 100
  const tierLabel = user.kyc === 'review' ? 'Verification in review' : `Tier ${user.tier} verified`

  const rows = [
    ...(LIVE ? [{ I: MessageCircle, l: 'Messages', v: '', to: '/messages' }] : [{ I: Store, l: 'My offers', v: `${myOffers.length} active`, to: '/p2p/orders' },
    { I: ShieldCheck, l: 'Escrow history', v: `${orders.length} orders`, to: '/wallet/history' }]),
    { I: Users, l: 'Communities', v: `${joined} joined`, to: '/communities' },
    ...(LIVE ? [] : [{ I: Gift, l: 'Referrals', v: '₦12,400 earned', tone: 'text-green', on: () => { copy(`https://blackstreet.app/r/${user.handle.slice(1)}`); toast.success('Referral link copied', { description: 'Earn ₦2,000 for every verified friend.' }) } }]),
    { I: LifeBuoy, l: 'Help & support', v: '', to: '/messages?t=support' },
  ]

  return (
    <div>
      <MHeader title="Profile" right={<><ThemeToggle /><MIconBtn icon={Settings} label="Settings" onClick={() => nav('/settings/menu')} /></>} />
      <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[18px] border border-line bg-surface p-4">
        <button type="button" onClick={() => nav('/profile/edit')} className="flex w-full items-center gap-3.5 text-left">
          <Avatar name={user.name} src={user.avatar} size={56} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 font-display text-[19px] font-bold"><span className="truncate">{user.name}</span>{user.tier >= 2 && <Verified compact />}</span>
            <span className="block truncate text-xs text-ink-3">{user.handle}{LIVE ? '' : ' · member since 2024'}</span>
            <span className={cn('mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold', user.tier >= 2 ? 'border-gold/40 bg-gold/10 text-gold' : 'border-line-strong bg-surface-3 text-ink-2')}><BadgeCheck className="size-3.5" />{tierLabel}</span>
          </span>
        </button>
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-4">
          {(LIVE ? [[String(joined), 'Communities'], [`T${user.tier}`, 'Tier'], [user.twoFA ? 'On' : 'Off', '2FA'], [user.pinSet ? 'Set' : 'None', 'PIN']] : [[<NumberTicker key="t" value={orders.length} />, 'Trades'], [`${completion}%`, 'Completion'], ['4.9', 'Rating'], [String(disputes), 'Disputes']]).map(([v, l], i) => (
            <div key={i}><p className="font-display text-[17px] font-bold num">{v}</p><p className="mt-0.5 text-[11px] text-ink-3">{l}</p></div>
          ))}
        </div>
      </m.section>

      {user.tier < 3 && (
        <button type="button" onClick={() => nav('/verification')} className="mt-3 flex w-full items-center gap-3 rounded-[16px] border border-gold/25 bg-[linear-gradient(120deg,#d5ad6224,transparent_75%)] p-4 text-left">
          <span className="grid size-10 place-items-center rounded-[10px] bg-gold/15 text-gold"><TrendingUp className="size-[18px]" /></span>
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Unlock Tier {user.tier + 1}</span><span className="block truncate text-xs text-ink-3">{user.tier === 1 ? 'Higher limits · P2P selling' : 'Unlimited limits · merchant tools'}</span></span>
          <ChevronRight className="size-4 text-gold" />
        </button>
      )}

      <div className="mt-3 rounded-[16px] border border-line bg-surface px-4">
        {rows.map((r, i) => (
          <button key={r.l} type="button" onClick={() => (r.on ? r.on() : nav(r.to!))} className={cn('flex w-full items-center gap-3 py-3.5 text-left', i > 0 && 'border-t border-line')}>
            <r.I className={cn('size-[18px]', i === 0 ? 'text-gold' : r.tone ?? 'text-ink-2')} />
            <span className="flex-1 text-[15px] font-medium">{r.l}</span>
            {r.v && <span className={cn('text-xs', r.tone ?? 'text-ink-3')}>{r.v}</span>}
            <ChevronRight className="size-4 text-ink-3" />
          </button>
        ))}
      </div>

      <button type="button" onClick={() => setOut(true)} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border border-line-strong bg-surface text-[15px] font-medium text-red"><LogOut className="size-[18px]" />Log out</button>
      <p className="mt-3 text-center text-xs text-ink-3">BlackStreet v3.2.1 · build 4820</p>

      <MSheet open={out} onClose={() => setOut(false)} title="Log out?">
        <p className="text-sm text-ink-2">Your balances and orders stay safe. You’ll need your password and 2FA code to sign back in.</p>
        <div className="mt-5 flex gap-3"><button type="button" className={mBtn.ghost} onClick={() => setOut(false)}>Stay</button><button type="button" className={cn(mBtn.gold, 'bg-red text-white')} onClick={() => { logout(); nav('/login', { replace: true }) }}>Log out</button></div>
      </MSheet>
    </div>
  )
}

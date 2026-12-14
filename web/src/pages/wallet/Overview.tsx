import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { TriangleAlert, Eye, EyeOff, FlaskConical, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, List, Wallet, Lock, Hourglass, Timer, ChevronRight, ShieldCheck, Banknote, Scale, KeyRound, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Badge, Button, IconBox, LinkMore, Modal, OtpInput, StatusBadge, Notice } from '@/components/ui'
import { Reveal, Stagger, Item, Spotlight, Shine } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { Money, txVisual, amountTone } from './shared'
import { cn, fmtTime, mmss } from '@/lib/utils'

export default function Overview() {
  const w = useApp((s) => s.wallet)
  const hide = useApp((s) => s.hideBalances)
  const toggleHide = useApp((s) => s.toggleHide)
  const orders = useApp((s) => s.orders)
  const txns = useApp((s) => s.txns)
  const user = useApp((s) => s.user)
  const setPin = useApp((s) => s.setPin)
  const nav = useNavigate()
  const [pinOpen, setPinOpen] = useState(false)
  const [pin, setPinV] = useState('')
  const [cur, setCur] = useState<'NGN' | 'USDT'>('NGN')
  useTitle('Wallet', hide ? 'Balances hidden · prototype environment' : 'Simulated balances · prototype environment')

  const total = w.available + w.reserved + w.pending
  const active = orders.filter((o) => ['new', 'reserved', 'paid'].includes(o.status))
  const rate = 1612.5

  return (
    <div className="space-y-5">
      <Reveal>
        <div className="flex gap-4 rounded-[16px] border border-line bg-surface p-5">
          <IconBox icon={TriangleAlert} tone="amber" size={34} />
          <div>
            <p className="font-display font-semibold">Prototype environment — no real funds move</p>
            <p className="mt-0.5 text-[13px] text-ink-2">Every balance, deposit, withdrawal and escrow reservation below is simulated. Live custody requires an authorised partner and country-specific regulatory approval.</p>
            <Link to="/how-it-works#p2p" className="mt-1 inline-block text-[13px] font-semibold text-gold hover:underline">Read the escrow protection policy</Link>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.05}>
        <section className="card gold-glow relative overflow-hidden p-6 grain">
          <div aria-hidden className="pointer-events-none absolute -right-20 -bottom-32 size-96 rounded-full bg-[radial-gradient(closest-side,#d5ad621f,transparent)]" />
          <div className="relative flex items-center justify-between">
            <button onClick={toggleHide} className="flex items-center gap-2 text-sm text-ink-2 hover:text-ink">Total wallet balance {hide ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            <Badge icon={FlaskConical}>Simulated prototype funds</Badge>
          </div>
          <div className="relative mt-4 flex items-center gap-4">
            <m.div key={String(hide) + cur} initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} className="font-display text-[48px] leading-none font-bold tracking-[-0.02em]">
              {cur === 'NGN' ? <Money value={total} animate /> : hide ? '•••••• USDT' : `${(total / rate + w.usdt).toLocaleString(undefined, { maximumFractionDigits: 2 })} USDT`}
            </m.div>
            <button onClick={() => setCur((c) => (c === 'NGN' ? 'USDT' : 'NGN'))} className="flex items-center gap-1 rounded-[7px] bg-gold-soft px-2.5 py-1 text-xs font-bold text-gold hover:bg-gold/25">{cur} <ChevronDown className="size-3.5" /></button>
          </div>
          <p className="relative mt-4 text-[13px] text-ink-3">Across NGN and USDT holdings · {hide ? '•••' : `${w.usdt.toLocaleString()} USDT held`} · last updated {fmtTime(Date.now())}</p>
          <div className="relative mt-5 flex gap-2.5">
            <Button icon={ArrowDownLeft} to="/wallet/deposit" className="group">Deposit<Shine /></Button>
            <Button variant="outline" icon={ArrowUpRight} to="/wallet/withdraw">Withdraw</Button>
            <Button variant="outline" icon={ArrowLeftRight} to="/wallet/transfer">Transfer</Button>
            <Button variant="outline" icon={List} to="/wallet/history">History</Button>
          </div>
        </section>
      </Reveal>

      <Stagger className="grid grid-cols-3 gap-4">
        {[
          { icon: Wallet, label: 'Available balance', v: w.available, sub: 'Ready for withdrawal, transfer or P2P orders', c: 'bg-green', tc: 'text-green' },
          { icon: Lock, label: 'Reserved balance', v: w.reserved, sub: `Locked against ${active.filter((o) => o.role === 'buyer').length} active P2P orders`, c: 'bg-gold', tc: 'text-gold' },
          { icon: Hourglass, label: 'Pending balance', v: w.pending, sub: `${w.pending > 0 ? 1 : 0} withdrawal awaiting settlement`, c: 'bg-amber', tc: 'text-amber' },
        ].map((b) => (
          <Item key={b.label}>
            <Spotlight className="card relative h-full overflow-hidden p-5">
              <span className={cn('absolute -inset-x-5 -top-5 h-[2px]', b.c)} />
              <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2"><b.icon className={cn('size-4', b.tc)} />{b.label}</p>
              <Money value={b.v} animate className="mt-3 block font-display text-[28px] font-bold" />
              <p className="mt-2 text-xs text-ink-3">{b.sub}</p>
            </Spotlight>
          </Item>
        ))}
      </Stagger>

      <div className="split grid grid-cols-[minmax(0,1fr)_368px] gap-5">
        <div className="space-y-5">
          <Reveal>
            <section className="card overflow-hidden">
              <header className="flex items-start justify-between border-b border-line px-5 py-4">
                <div><h3 className="font-display text-[17px] font-semibold">Active P2P orders</h3><p className="text-[13px] text-ink-3">Funds reserved by the custody partner until each order resolves</p></div>
                <LinkMore to="/p2p/orders">View all</LinkMore>
              </header>
              {active.length === 0 && <p className="px-5 py-10 text-center text-sm text-ink-3">No active orders. <Link to="/p2p" className="text-gold">Browse offers</Link></p>}
              {active.map((o) => {
                const s = sellerById(o.sellerId)!
                const status = o.role === 'buyer' ? (o.status === 'paid' ? 'awaiting_seller' : o.status === 'reserved' ? 'reserved' : 'awaiting_buyer') : 'awaiting_buyer'
                const left = o.reservedAt ? Math.max(0, 30 * 60 - (Date.now() - o.reservedAt) / 1000) : 0
                return (
                  <Link key={o.id} to={o.role === 'buyer' ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`} className="flex items-center gap-4 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-surface-2">
                    <Avatar name={s.name} size={38} />
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-semibold">{o.role === 'buyer' ? 'Buy' : 'Sell'} {o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT</p>
                      <p className="text-xs text-ink-3">{s.name} · {o.method.toLowerCase()}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Money value={o.ngn} className="font-display font-semibold" />
                      <div className="flex items-center gap-2"><span className="flex items-center gap-1 font-mono text-[11px] text-ink-3"><Timer className="size-3" />{left > 29 * 60 ? 'Just opened' : `${mmss(left)} left`}</span><StatusBadge status={status} /></div>
                    </div>
                  </Link>
                )
              })}
            </section>
          </Reveal>

          <Reveal>
            <section className="card overflow-hidden">
              <header className="flex items-start justify-between border-b border-line px-5 py-4">
                <div><h3 className="font-display text-[17px] font-semibold">Recent wallet activity</h3><p className="text-[13px] text-ink-3">Last 4 movements across available, reserved and pending funds</p></div>
                <LinkMore to="/wallet/history">Full history</LinkMore>
              </header>
              {txns.slice(0, 4).map((t) => {
                const v = txVisual(t)
                return (
                  <Link key={t.id} to={`/wallet/history/${t.id}`} className="flex items-center gap-4 border-b border-line px-5 py-4 transition-colors last:border-0 hover:bg-surface-2">
                    <IconBox icon={v.icon} tone={v.tone} size={38} className="rounded-full" />
                    <div className="min-w-0 flex-1"><p className="font-display font-semibold">{t.title}</p><p className="font-mono text-[11px] text-ink-3">{t.id}</p></div>
                    <div className="flex flex-col items-end gap-1.5"><Money value={t.amount} signed className={cn('font-display font-semibold', amountTone(t.amount))} /><StatusBadge status={t.status} /></div>
                  </Link>
                )
              })}
            </section>
          </Reveal>
        </div>

        <div className="space-y-5">
          <Reveal>
            <section className="card overflow-hidden">
              <header className="border-b border-line px-5 py-4"><h3 className="font-display text-[17px] font-semibold">Reserved funds</h3><p className="text-[13px] text-ink-3">Held against open orders</p></header>
              <div className="px-5 py-3">
                {active.filter((o) => o.role === 'buyer').map((o) => (
                  <div key={o.id} className="flex items-center gap-3 py-2.5">
                    <span className="h-8 w-[2px] rounded-full bg-gold" />
                    <div className="flex-1"><p className="text-sm font-medium">{sellerById(o.sellerId)!.name}</p><p className="font-mono text-[11px] text-ink-3">{o.id}</p></div>
                    <Money value={o.ngn} className="font-display text-sm font-semibold text-gold" />
                  </div>
                ))}
                <div className="mt-2 flex justify-between border-t border-line pt-3 text-sm"><span className="text-ink-2">Total reserved</span><Money value={w.reserved} className="font-display text-lg font-bold" /></div>
                <p className="mt-2 pb-2 text-xs text-ink-3">Reserved funds cannot be withdrawn or transferred. They release automatically when an order completes or is cancelled.</p>
              </div>
            </section>
          </Reveal>
          <Reveal>
            <section className="card overflow-hidden">
              <header className="border-b border-line px-5 py-4"><h3 className="font-display text-[17px] font-semibold">Quick actions</h3></header>
              <div className="p-2">
                {[[ShieldCheck, 'Start a P2P order', 'Browse verified offers', '/p2p'], [Banknote, 'Deposit funds', 'Simulated bank transfer', '/wallet/deposit'], [Scale, 'Open a dispute', 'On an active order', active[0] ? `/disputes/new/${active[0].id}` : '/p2p/orders'], [KeyRound, 'Wallet security', 'PIN, 2FA and devices', '/settings/security']].map(([I, t, s, to]) => (
                  <button key={t as string} onClick={() => nav(to as string)} className="group flex w-full items-center gap-3 rounded-[10px] px-3 py-3 text-left transition-colors hover:bg-surface-2">
                    <IconBox icon={I as typeof ShieldCheck} size={34} />
                    <div className="flex-1"><p className="text-[15px] font-medium">{t as string}</p><p className="text-xs text-ink-3">{s as string}</p></div>
                    <ChevronRight className="size-4 text-ink-3 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            </section>
          </Reveal>
          <Reveal>
            <section className="card overflow-hidden">
              <header className="border-b border-line px-5 py-4"><h3 className="font-display text-[17px] font-semibold">Security checkpoint</h3></header>
              <div className="p-5">
                {user.pinSet ? (
                  <Notice tone="green" title="Transaction PIN active">Required for every withdrawal and transfer.</Notice>
                ) : (
                  <>
                    <div className="flex gap-3"><IconBox icon={ShieldCheck} tone="amber" size={34} /><div><p className="text-sm font-semibold">Transaction PIN not set</p><p className="text-xs text-ink-3">Required before your first withdrawal</p></div></div>
                    <Button block icon={KeyRound} className="group mt-4" onClick={() => setPinOpen(true)}>Set up transaction PIN<Shine /></Button>
                  </>
                )}
              </div>
            </section>
          </Reveal>
        </div>
      </div>

      <Modal open={pinOpen} onClose={() => setPinOpen(false)} width={480}>
        <IconBox icon={KeyRound} size={44} />
        <h2 className="mt-4 font-display text-2xl font-bold">Create your transaction PIN</h2>
        <p className="mt-1 text-sm text-ink-2">Six digits. You’ll enter it for every withdrawal and transfer. Avoid birthdays and repeated numbers.</p>
        <div className="mt-6"><OtpInput value={pin} onChange={setPinV} mask size={56} /></div>
        <Button block className="mt-6" disabled={pin.length < 6 || /^(\d)\1+$/.test(pin)} onClick={() => { setPin(); setPinOpen(false); toast.success('Transaction PIN set', { description: 'Withdrawals are now enabled.' }) }}>Save PIN</Button>
        {/^(\d)\1+$/.test(pin) && <p className="mt-2 text-center text-xs text-red">Too easy to guess — avoid repeated digits.</p>}
      </Modal>
    </div>
  )
}

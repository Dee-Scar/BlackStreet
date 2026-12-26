import { useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Check, Info, ShieldCheck, TriangleAlert, Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, BackLink, Button, Checkbox, IconBox, Modal, Notice, Panel, Row, Stepper, Verified } from '@/components/ui'
import { Shine } from '@/components/fx'
import { offerById, sellerById } from '@/data/p2p'
import { ngn, sleep } from '@/lib/utils'
import { BUY_STEPS, Steps, usdtFmt } from './shared'

export default function BuyReview() {
  const { offerId = '' } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const createOrder = useApp((s) => s.createOrder)
  const reserveOrder = useApp((s) => s.reserveOrder)
  const [agree, setAgree] = useState(false)
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'reserving' | 'locked'>('idle')
  const off = offerById(offerId)
  const selling = off?.side === 'buy'
  useTitle('Review your order', 'Step 2 of 5 · order not yet created')
  const amt = Number(sp.get('amt'))
  const method = sp.get('method') ?? 'Bank transfer'
  if (!off || !amt) return <Navigate to="/p2p" replace />
  const s = sellerById(off.sellerId)!
  const qty = Math.round((amt / off.rate) * 100) / 100
  const ref = 'BS-P2P-•••••'

  const confirm = async () => {
    setPhase('reserving')
    const o = createOrder({ offerId: off.id, qty, method, role: selling ? 'seller' : 'buyer' })
    await sleep(1400)
    reserveOrder(o.id)
    setPhase('locked')
    await sleep(700)
    toast.success(selling ? 'Your USDT is reserved' : `${s.name}'s USDT is reserved`, { description: `Order ${o.id} is open.` })
    nav(selling ? `/p2p/sell/${o.id}` : `/p2p/orders/${o.id}`, { replace: true })
  }

  return (
    <div>
      <BackLink to={`/p2p/buy/${off.id}?amt=${amt}&method=${encodeURIComponent(method)}`}>Back to amount</BackLink>
      <Stepper steps={BUY_STEPS} current={1} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Parties">
            <div className="flex items-center gap-4 border-b border-line pb-4">
              <Avatar name={user.name} src={user.avatar} size={42} />
              <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">{selling ? 'SELLER (YOU)' : 'BUYER (YOU)'}</p><p className="font-display text-[16px] font-semibold">{user.name}</p><p className="text-xs text-ink-3">{user.handle} · {selling ? `releasing ${usdtFmt(qty)} USDT` : `paying ${ngn(amt)} by ${method.toLowerCase()}`}</p></div>
            </div>
            <div className="flex items-center gap-4 pt-4">
              <Avatar name={s.name} size={42} />
              <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">{selling ? 'BUYER' : 'SELLER'}</p><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[16px] font-semibold">{s.name}{s.verified && <Verified />}</p><p className="text-xs text-ink-3">{s.orders.toLocaleString()} orders · {s.completion}% completion · {selling ? `paying ${ngn(amt)}` : `releasing ${usdtFmt(qty)} USDT`}</p></div>
            </div>
          </Panel>
          <Panel title="What happens when you confirm" sub="Read this before you create the order">
            <Steps items={selling ? [
              { title: 'Your USDT is reserved first', body: `${usdtFmt(qty)} USDT moves from your available balance into reservation. You cannot withdraw or sell it while the order is open.`, tone: 'amber' },
              { title: 'The buyer pays you directly', body: `${s.name} transfers ${ngn(amt)} to your bank account within 30 minutes.`, tone: 'blue' },
              { title: 'You confirm and the USDT releases', body: 'Only confirm once the money has actually landed. Releasing cannot be undone.', tone: 'green' },
            ] : [
              { title: "The seller's funds are reserved first", body: `${usdtFmt(qty)} USDT is locked by the custody partner before you are asked to send any money. The seller cannot withdraw or spend it while your order is open.`, tone: 'amber' },
              { title: 'You pay the seller directly', body: "BlackStreet does not hold your naira. You transfer it to the seller's bank account yourself, within 30 minutes.", tone: 'blue' },
              { title: 'The seller confirms and the USDT releases', body: 'Marking your payment as sent is only a claim. The reserved USDT moves to your wallet when the seller confirms receipt — or when a dispute is decided.', tone: 'green' },
            ]} />
          </Panel>
          <Panel title={selling ? "Merchant's terms" : "Seller's terms"} sub="You must accept these to continue">
            <ul className="space-y-3">
              {['Transfer must come from a bank account in your own name.', `Use ${ref} as the transfer narration.`, 'Pay within 30 minutes or the order is cancelled automatically.', 'Do not mention crypto, USDT or BlackStreet in the transfer narration.'].map((t) => (
                <li key={t} className="flex gap-3 text-sm text-ink-2"><Check className="mt-0.5 size-4 shrink-0 text-gold" />{t}</li>
              ))}
            </ul>
            <div className="mt-5 border-t border-line pt-4"><Checkbox checked={agree} onChange={setAgree}><span className="text-sm text-ink">I have read and accept the {selling ? "merchant's" : "seller's"} terms and the escrow protection policy.</span></Checkbox></div>
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Order summary">
            <Row label={selling ? 'Buyer' : 'Seller'} value={s.name} />
            <Row label="Rate" value={`${ngn(off.rate)} / USDT`} />
            <Row label={selling ? 'You sell' : 'You pay'} value={selling ? `${usdtFmt(qty)} USDT` : ngn(amt)} />
            <Row label="You receive" value={selling ? ngn(amt) : `${usdtFmt(qty)} USDT`} valueClass="text-green" />
            <Row label="Payment method" value={method} />
            <Row label="Escrow fee" value="₦0.00" />
            <Row label="Payment window" value="30 minutes" />
            <div className="mt-2 border-t border-line pt-3"><Row label={selling ? 'You reserve' : 'Total due'} value={selling ? `${usdtFmt(qty)} USDT` : ngn(amt)} strong /></div>
          </Panel>
          <Notice icon={Info} title="You can still cancel">Cancelling before {selling ? 'the buyer marks' : 'you mark'} payment as sent costs nothing and releases the reservation immediately.</Notice>
          <Button block size="lg" icon={ShieldCheck} disabled={!agree} className="group" onClick={() => setOpen(true)}>Confirm &amp; reserve funds<Shine /></Button>
          {!agree && <p className="-mt-2 text-center text-xs text-ink-3">Accept the terms to continue</p>}
          <Button block variant="ghost" onClick={() => nav(-1)}>Go back</Button>
        </div>
      </div>

      <Modal open={open} onClose={() => phase === 'idle' && setOpen(false)} width={520}>
        <AnimatePresence mode="wait">
          {phase === 'idle' ? (
            <m.div key="q" exit={{ opacity: 0 }}>
              <IconBox icon={ShieldCheck} size={46} />
              <h3 className="mt-4 font-display text-[24px] font-bold">Confirm this order?</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{selling ? `We will reserve ${usdtFmt(qty)} USDT from your balance. ${s.name} will then have 30 minutes to send ${ngn(amt)} to your bank account.` : `We will ask the custody partner to reserve ${usdtFmt(qty)} USDT from ${s.name}. You will then have 30 minutes to send ${ngn(amt)} to their bank account.`}</p>
              <div className="mt-5 rounded-[12px] border border-line bg-surface-2 px-4 py-1">
                <Row label={selling ? 'You sell' : 'You pay'} value={selling ? `${usdtFmt(qty)} USDT` : ngn(amt)} />
                <Row label="You receive" value={selling ? ngn(amt) : `${usdtFmt(qty)} USDT`} valueClass="text-green" />
                <Row label={selling ? 'Reserved from you' : 'Reserved from seller'} value={`${usdtFmt(qty)} USDT`} valueClass="text-gold" />
                <Row label="Payment window" value="30 minutes" />
              </div>
              <div className="mt-4 flex gap-3"><IconBox icon={TriangleAlert} tone="amber" size={34} /><div><p className="font-display text-[15px] font-semibold">Simulated reservation</p><p className="text-[13px] text-ink-2">No real custody provider is connected in this prototype. Nothing is actually locked.</p></div></div>
              <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setOpen(false)}>Not yet</Button><Button icon={Check} onClick={confirm}>Yes, reserve funds</Button></div>
            </m.div>
          ) : (
            <m.div key="r" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center py-8 text-center">
              <div className="relative grid size-24 place-items-center">
                <m.span className="absolute inset-0 rounded-full border-2 border-gold/30" animate={{ scale: [1, 1.25], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} />
                <span className={`grid size-20 place-items-center rounded-full ${phase === 'locked' ? 'bg-green-soft text-green' : 'bg-gold-soft text-gold'}`}>
                  {phase === 'locked' ? <Lock className="size-8" /> : <Loader2 className="size-8 animate-spin" />}
                </span>
              </div>
              <p className="mt-6 font-display text-xl font-semibold">{phase === 'locked' ? 'Funds reserved' : 'Requesting reservation…'}</p>
              <p className="mt-1 text-sm text-ink-2">{phase === 'locked' ? `${usdtFmt(qty)} USDT is locked for this order.` : 'Asking the custody partner to lock the funds.'}</p>
            </m.div>
          )}
        </AnimatePresence>
      </Modal>
    </div>
  )
}

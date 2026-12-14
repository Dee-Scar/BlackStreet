import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowRight, ArrowUpDown, Landmark, ShieldCheck, Smartphone, Globe, Wallet, SearchX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, BackLink, Button, Empty, LinkMore, Notice, OptionCard, Panel, Row, Stepper, Verified } from '@/components/ui'
import { Shine } from '@/components/fx'
import { offerById, sellerById } from '@/data/p2p'
import { cn, formatInputAmount, ngn, parseAmount } from '@/lib/utils'
import { BUY_STEPS, usdtFmt } from './shared'

const methodIcon: Record<string, typeof Landmark> = { 'Bank transfer': Landmark, 'Mobile money': Smartphone, Wise: Globe, Opay: Wallet }

export default function BuyAmount() {
  const { offerId = '' } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const off = offerById(offerId)
  const wallet = useApp((s) => s.wallet)
  const banks = useApp((s) => s.bankAccounts)
  const selling = off?.side === 'buy' // merchant buys USDT → you sell
  useTitle(selling ? 'Sell USDT' : 'Buy USDT', 'Step 1 of 5 · order not yet created')

  const initial = Number(sp.get('amt')) || (off ? Math.min(off.max, Math.max(off.min, Math.round(1000 * off.rate))) : 0)
  const [pay, setPay] = useState(formatInputAmount(initial.toFixed(2)))
  const [recv, setRecv] = useState(off ? usdtFmt(initial / off.rate) : '')
  const [method, setMethod] = useState(sp.get('method') ?? off?.methods[0] ?? 'Bank transfer')
  const [flip, setFlip] = useState(false)

  const amt = parseAmount(pay)
  const qty = off ? Math.round((amt / off.rate) * 100) / 100 : 0
  const error = useMemo(() => {
    if (!off) return ''
    if (!amt) return 'Enter an amount'
    if (amt < off.min) return `Minimum for this offer is ${ngn(off.min, 0)}`
    if (amt > off.max) return `Maximum for this offer is ${ngn(off.max, 0)}`
    if (!selling && amt > wallet.available) return `Exceeds your available balance of ${ngn(wallet.available)}`
    if (selling && qty > wallet.usdt) return `You only have ${usdtFmt(wallet.usdt)} USDT available`
    if (qty > off.available) return `Seller only has ${usdtFmt(off.available)} USDT on this offer`
    return ''
  }, [amt, qty, off, selling, wallet])

  if (!off) return <div className="card"><Empty icon={SearchX} title="This offer is no longer available" action={<Button to="/p2p">Back to marketplace</Button>}>The seller may have paused it or run out of balance.</Empty></div>
  const s = sellerById(off.sellerId)!

  const onPay = (v: string) => { const f = formatInputAmount(v); setPay(f); setRecv(usdtFmt(parseAmount(f) / off.rate)) }
  const onRecv = (v: string) => { const f = formatInputAmount(v); setRecv(f); setPay(formatInputAmount((parseAmount(f) * off.rate).toFixed(2))) }
  const bankSub = (mm: string) => mm === 'Bank transfer' ? `${banks[0]?.bank ?? 'GTBank'} ••••${banks[0]?.last4 ?? '4471'} · Adeola Okafor` : mm === 'Mobile money' ? 'Opay ••••2290' : mm === 'Wise' ? 'Wise USD balance' : 'Linked wallet'

  const ngnBox = (
    <div key="ngn">
      <p className="mb-2 text-[13px] text-ink-2">{selling ? 'You receive' : 'You pay'}</p>
      <div className={cn('flex h-[62px] items-center gap-3 rounded-[12px] border bg-surface-2 px-5 transition-[border,box-shadow] focus-within:shadow-[0_0_0_4px_#d5ad6218]', error && amt ? 'border-red/80' : 'border-gold/80')}>
        <span className="font-display text-[26px] font-semibold text-ink-3">₦</span>
        <input value={pay} onChange={(e) => onPay(e.target.value)} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-display text-[26px] font-semibold outline-none num" aria-label="Naira amount" />
        <span className="rounded-[7px] bg-surface-3 px-2.5 py-1 text-xs font-bold">NGN</span>
      </div>
      <p className={cn('mt-2 text-xs', error && amt ? 'text-red' : 'text-ink-3')}>{error && amt ? error : `Limits ${ngn(off.min, 0)} – ${ngn(off.max, 0)} · available balance ${selling ? usdtFmt(wallet.usdt) + ' USDT' : ngn(wallet.available)}`}</p>
    </div>
  )
  const usdtBox = (
    <div key="usdt">
      <p className="mb-2 text-[13px] text-ink-2">{selling ? 'You sell' : 'You receive'}</p>
      <div className="flex h-[62px] items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-5 focus-within:border-gold">
        <input value={recv} onChange={(e) => onRecv(e.target.value)} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-display text-[26px] font-semibold outline-none num" aria-label="USDT amount" />
        <span className="rounded-[7px] bg-surface-3 px-2.5 py-1 text-xs font-bold">USDT</span>
      </div>
      <p className="mt-2 text-xs text-ink-3">{selling ? `Merchant wants up to ${usdtFmt(off.available)} USDT on this offer` : `Seller has ${usdtFmt(off.available)} USDT available for this offer`}</p>
    </div>
  )

  return (
    <div>
      <BackLink to={`/p2p/sellers/${s.id}`}>Back to {s.name}</BackLink>
      <Stepper steps={BUY_STEPS} current={0} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title={selling ? 'You are selling to' : 'You are buying from'} action={<LinkMore to={`/p2p/sellers/${s.id}`}>View profile</LinkMore>}>
            <div className="flex items-center gap-4">
              <Avatar name={s.name} size={44} />
              <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[16px] font-semibold">{s.name}{s.verified && <Verified />}</p><p className="text-xs text-ink-3">{s.orders.toLocaleString()} orders · {s.completion}% completion · releases in {s.release}</p></div>
              <div className="text-right"><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">RATE</p><p className="font-display text-xl font-bold text-gold">{ngn(off.rate)} / USDT</p></div>
            </div>
          </Panel>
          <Panel title={`How much do you want to ${selling ? 'sell' : 'buy'}?`}>
            <m.div layout className="flex flex-col">
              {flip ? usdtBox : ngnBox}
              <button onClick={() => setFlip((v) => !v)} className="mx-auto my-3 grid size-9 place-items-center rounded-full border border-line bg-surface-3 text-ink-2 transition-transform hover:rotate-180 hover:text-gold" aria-label="Swap fields"><ArrowUpDown className="size-4" /></button>
              {flip ? ngnBox : usdtBox}
            </m.div>
            <div className="mt-4 flex gap-2">
              {[0.25, 0.5, 1].map((p) => {
                const cap = selling ? Math.min(off.max, wallet.usdt * off.rate) : Math.min(off.max, wallet.available)
                return <button key={p} onClick={() => onPay((cap * p).toFixed(2))} className="rounded-[8px] border border-line bg-surface-2 px-3 py-1.5 text-xs text-ink-2 hover:border-gold hover:text-gold">{p === 1 ? 'Max' : `${p * 100}%`}</button>
              })}
            </div>
          </Panel>
          <Panel title={selling ? 'Receive with' : 'Pay with'} sub={`Only methods the ${selling ? 'merchant' : 'seller'} accepts are shown`} bodyClass="space-y-3">
            {off.methods.map((mm) => <OptionCard key={mm} selected={method === mm} onClick={() => setMethod(mm)} icon={methodIcon[mm] ?? Landmark} title={mm} sub={bankSub(mm)} meta={mm === 'Bank transfer' ? 'Instant' : undefined} />)}
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Order summary">
            <Row label="Rate" value={`${ngn(off.rate)} / USDT`} />
            <Row label={selling ? 'You sell' : 'You pay'} value={selling ? `${usdtFmt(qty)} USDT` : ngn(amt)} />
            <Row label="You receive" value={selling ? ngn(amt) : `${usdtFmt(qty)} USDT`} valueClass="text-green" />
            <Row label="Escrow fee" value={`₦0.00 — paid by ${selling ? 'merchant' : 'seller'}`} />
            <Row label="Payment window" value={`${off.window} minutes`} />
            <div className="mt-2 border-t border-line pt-3"><Row label={selling ? 'You reserve' : 'Total due'} value={selling ? `${usdtFmt(qty)} USDT` : ngn(amt)} strong /></div>
          </Panel>
          <Notice tone="green" icon={ShieldCheck} title="Nothing moves until you confirm">
            {selling ? `On the next step your ${usdtFmt(qty)} USDT is reserved before the merchant is asked to pay. You confirm receipt before it releases.` : `On the next step the seller's ${usdtFmt(qty)} USDT is reserved before you are asked to pay. You can cancel freely until you mark payment as sent.`}
          </Notice>
          <Button block size="lg" iconRight={ArrowRight} disabled={!!error} className="group" onClick={() => nav(`/p2p/buy/${off.id}/review?amt=${amt}&method=${encodeURIComponent(method)}`)}>Review order<Shine /></Button>
          <Button block variant="ghost" onClick={() => nav('/p2p')}>Cancel</Button>
        </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { toast } from 'sonner'
import { ArrowRight, Check, ChevronDown, Copy, Loader2, Minus, Plus } from 'lucide-react'
import { MBottomAction, MHeader, MLabel, MSheet } from '@/components/mobile'
import { MDetails, mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices, BRANDS, brandBy, type GiftPurchase } from '@/store/services'
import { cn, copy, ngn, sleep } from '@/lib/utils'
import { PickList } from '@/m/bills/shared'
import { BrandMark } from './Hub'

const DENOMS = [10, 25, 50, 100, 200]

/** M42.2 — Buy gift card */
export default function GiftBuy() {
  useTitle('Buy gift card')
  const { brand: bp = 'Amazon' } = useParams()
  const nav = useNavigate()
  const [brand, setBrand] = useState(brandBy(bp).id)
  const b = brandBy(brand)
  const available = useApp((s) => s.wallet.available)
  const buyGift = useServices((s) => s.buyGift)
  const [usd, setUsd] = useState(50)
  const [custom, setCustom] = useState(false)
  const [qty, setQty] = useState(1)
  const [pick, setPick] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<GiftPurchase | null>(null)
  const total = usd * qty * b.buy

  const buy = async () => {
    if (usd < 5) return toast.error('Minimum card value is $5')
    if (total > available) return toast.error('Not enough in your NGN wallet', { description: `You need ${ngn(total - available)} more.`, action: { label: 'Add funds', onClick: () => nav('/wallet/deposit') } })
    setBusy(true)
    await sleep(1000)
    setDone(buyGift({ brand: b.id, usd, qty, rate: b.buy }))
    setBusy(false)
  }

  return (
    <div>
      <MHeader title="Buy gift card" back="/giftcards" />
      <button type="button" onClick={() => setPick(true)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3 text-left">
        <BrandMark id={b.id} size={40} />
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{b.id} · United States</span><span className="block text-xs text-ink-3">Digital code · delivered instantly</span></span>
        <ChevronDown className="size-4 text-ink-3" />
      </button>

      <MLabel className="mt-4">Denomination</MLabel>
      <div className="grid grid-cols-3 gap-2.5">
        {DENOMS.map((d) => {
          const on = !custom && usd === d
          return (
            <m.button key={d} type="button" whileTap={{ scale: 0.96 }} onClick={() => { setCustom(false); setUsd(d) }}
              className={cn('rounded-[14px] border bg-surface py-3 text-center transition-colors', on ? 'border-gold/80 bg-gold/[0.06]' : 'border-line')}>
              <span className={cn('block font-display text-[17px] font-bold', on && 'text-gold')}>${d}</span>
              <span className="block text-[11px] text-ink-3">{ngn(d * b.buy, 0)}</span>
            </m.button>
          )
        })}
        <button type="button" onClick={() => setCustom(true)} className={cn('rounded-[14px] border bg-surface py-2 text-center transition-colors', custom ? 'border-gold/80 bg-gold/[0.06]' : 'border-line')}>
          {custom ? (
            <span className="flex items-center justify-center gap-0.5 font-display text-[17px] font-bold text-gold">$<input autoFocus inputMode="numeric" aria-label="Custom value in dollars" value={usd || ''} onChange={(e) => setUsd(Math.min(500, Number(e.target.value.replace(/\D/g, '')) || 0))} className="w-14 bg-transparent text-center outline-none" /></span>
          ) : <span className="block font-display text-[17px] font-bold">Custom</span>}
          <span className="block text-[11px] text-ink-3">{custom ? '$5 – $500' : 'Enter'}</span>
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-[14px] border border-line bg-surface px-4 py-3">
        <span className="text-[14px] text-ink-2">Quantity</span>
        <span className="flex items-center gap-3">
          <button type="button" aria-label="Fewer" disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="grid size-8 place-items-center rounded-full bg-surface-3 disabled:opacity-40"><Minus className="size-4" /></button>
          <m.span key={qty} initial={{ scale: 0.7 }} animate={{ scale: 1 }} className="w-5 text-center font-display text-[17px] font-bold">{qty}</m.span>
          <button type="button" aria-label="More" disabled={qty >= 10} onClick={() => setQty(qty + 1)} className="grid size-8 place-items-center rounded-full bg-gold/15 text-gold disabled:opacity-40"><Plus className="size-4" /></button>
        </span>
      </div>

      <MDetails className="mt-3" rows={[
        ['Card value', `$${usd.toFixed(2)} × ${qty}`],
        ['Rate', `${ngn(b.buy, 0)} / $1`],
        ['Service fee', ngn(0), 'text-green'],
        [<span key="t" className="font-semibold text-ink">You pay</span>, <span key="v" className="font-display text-[17px] font-bold text-gold">{ngn(total)}</span>],
      ]} />

      <MBottomAction>
        <button type="button" onClick={buy} disabled={busy} className={mBtn.gold}>{busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}{busy ? 'Buying…' : 'Buy with wallet'}</button>
      </MBottomAction>

      <MSheet open={pick} onClose={() => setPick(false)} title="Choose a brand">
        <PickList items={BRANDS.map((x) => x.id)} value={b.id} onPick={(v) => { setBrand(v); setPick(false) }}
          render={(v) => <span className="flex items-center gap-3"><BrandMark id={v} size={30} />{v}</span>} />
      </MSheet>

      <MSheet open={!!done} onClose={() => nav('/giftcards')} title="Your gift card codes">
        {done && (
          <div>
            <p className="text-sm text-ink-3">{done.brand} · ${done.usd} × {done.qty} — {ngn(done.ngn)} paid from your wallet. Simulated codes.</p>
            <div className="mt-4 space-y-2">
              {done.codes.map((c) => (
                <button key={c} type="button" onClick={() => { copy(c); toast.success('Code copied') }} className="flex w-full items-center justify-between rounded-[12px] border border-gold/30 bg-gold/[0.06] px-4 py-3 font-mono text-[14px] font-semibold">
                  {c}<Copy className="size-4 text-gold" />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => nav('/giftcards')} className={mBtn.gold + ' mt-5 w-full'}><Check className="size-[18px]" />Done</button>
          </div>
        )}
      </MSheet>
    </div>
  )
}

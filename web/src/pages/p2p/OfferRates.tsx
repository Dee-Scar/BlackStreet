import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowRight, Landmark, Smartphone, Globe, CreditCard, Lock, Check, Rocket, ListChecks } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Button, IconBox, Modal, Notice, Panel, Row, Segmented, Stepper } from '@/components/ui'
import { Shine } from '@/components/fx'
import { SuccessDialog } from '@/components/SuccessDialog'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { OFFER_STEPS, OfferPreview } from './CreateOffer'
import { clearDraft, effectiveRate, loadDraft, MARKET_REF, saveDraft, type OfferDraft } from './offerDraft'
import { usdtFmt } from './shared'

function MoneyField({ label, value, onChange, unit, prefix = '₦', hint, error }: { label: string; value: string; onChange: (v: string) => void; unit: string; prefix?: string; hint?: string; error?: string }) {
  return (
    <div>
      <p className="mb-2 text-[13px] text-ink-2">{label}</p>
      <div className={cn('flex h-12 items-center gap-1.5 rounded-[10px] border bg-surface-2 px-4 transition-[border,box-shadow] focus-within:border-gold focus-within:shadow-[0_0_0_4px_#d5ad6218]', error ? 'border-red/80' : 'border-line')}>
        {prefix && <span className="font-display text-lg font-semibold text-ink-2">{prefix}</span>}
        <input value={value} onChange={(e) => onChange(formatInputAmount(e.target.value))} inputMode="decimal" className="min-w-0 flex-1 bg-transparent font-display text-lg font-semibold outline-none num" />
        <span className="text-xs font-semibold text-ink-3">{unit}</span>
      </div>
      {(error || hint) && <p className={cn('mt-1.5 text-xs', error ? 'text-red' : 'text-ink-3')}>{error || hint}</p>}
    </div>
  )
}

export default function OfferRates() {
  useTitle('Create a P2P offer', 'Step 2 of 3 · pricing and limits')
  const nav = useNavigate()
  const wallet = useApp((s) => s.wallet)
  const banks = useApp((s) => s.bankAccounts)
  const publishOffer = useApp((s) => s.publishOffer)
  const [d, setD] = useState(loadDraft)
  const [rate, setRate] = useState(formatInputAmount(d.rate.toFixed(2)))
  const [margin, setMargin] = useState(String(d.margin))
  const [min, setMin] = useState(formatInputAmount(String(d.min)))
  const [max, setMax] = useState(formatInputAmount(String(d.max)))
  const [avail, setAvail] = useState(formatInputAmount(d.available.toFixed(2)))
  const [review, setReview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const draft: OfferDraft = { ...d, rate: parseAmount(rate), margin: Number(margin) || 0, min: parseAmount(min), max: parseAmount(max), available: parseAmount(avail) }
  const eff = effectiveRate(draft)
  const diff = ((eff - MARKET_REF) / MARKET_REF) * 100
  const selling = d.side === 'sell'
  const errors = useMemo(() => ({
    rate: eff <= 0 ? 'Enter a rate' : Math.abs(diff) > 5 ? 'More than 5% from market — buyers are unlikely to take this' : '',
    min: draft.min < 5000 ? 'Minimum order is at least ₦5,000' : '',
    max: draft.max <= draft.min ? 'Maximum must be above the minimum' : '',
    avail: draft.available <= 0 ? 'Enter an amount' : selling && draft.available > wallet.usdt ? `You only hold ${usdtFmt(wallet.usdt)} USDT available` : '',
    methods: draft.methods.length === 0 ? 'Choose at least one method' : '',
  }), [eff, diff, draft.min, draft.max, draft.available, draft.methods.length, selling, wallet.usdt])
  const valid = Object.values(errors).every((e) => !e)

  const total = wallet.usdt + wallet.usdtReserved
  const pctA = Math.min(100, (draft.available / total) * 100)
  const pctR = Math.min(100 - pctA, (wallet.usdtReserved / total) * 100)

  const methods = [
    { k: 'Bank transfer', I: Landmark, sub: `${banks[0]?.bank ?? 'GTBank'} ••••${banks[0]?.last4 ?? '7190'} · Adeola Okafor`, ok: true },
    { k: 'Mobile money', I: Smartphone, sub: 'Opay ••••2290', ok: true },
    { k: 'Wise', I: Globe, sub: 'Not connected — connect in Settings', ok: true },
    { k: 'Card payment', I: CreditCard, sub: 'Not available for sellers', ok: false },
  ]
  const toggleMethod = (k: string) => setD((x) => ({ ...x, methods: x.methods.includes(k) ? x.methods.filter((y) => y !== k) : x.methods.length >= 3 ? x.methods : [...x.methods, k] }))

  const publish = async () => {
    setBusy(true)
    await sleep(1200)
    publishOffer({ side: d.side, asset: d.asset, rate: eff, min: draft.min, max: draft.max, available: draft.available, methods: draft.methods, window: d.window })
    clearDraft(); setBusy(false); setReview(false); setDone(true)
    setTimeout(() => toast('Watching for buyers…', { description: 'You will be notified the moment an order reserves your USDT.' }), 600)
  }

  return (
    <div>
      <Stepper steps={OFFER_STEPS} current={1} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Exchange rate" sub={`Market reference ${ngn(MARKET_REF)} / USDT`}>
            <Segmented id="ratemode" className="mb-5 grid w-full grid-cols-2" value={d.rateMode} onChange={(v) => setD((x) => ({ ...x, rateMode: v }))} options={[{ value: 'fixed', label: 'Fixed rate' }, { value: 'float', label: 'Floating (market + margin)' }]} />
            <div className="grid grid-cols-2 gap-4">
              {d.rateMode === 'fixed'
                ? <MoneyField label="Your rate" value={rate} onChange={setRate} unit="per USDT" error={errors.rate} hint={`${diff >= 0 ? '+' : ''}${diff.toFixed(2)}% ${diff >= 0 ? 'above' : 'below'} market reference`} />
                : <MoneyField label="Margin over market" prefix="" value={margin} onChange={(v) => setMargin(v)} unit="%" error={errors.rate} hint={`Effective rate ${ngn(eff)} — moves with the market`} />}
              <MoneyField label={`Buyer pays for 1,000 ${d.asset}`} value={formatInputAmount((eff * 1000).toFixed(2))} onChange={() => {}} unit="NGN" hint="Preview at the top of your range" />
            </div>
          </Panel>

          <Panel title="Order limits & available amount">
            <div className="grid grid-cols-2 gap-4">
              <MoneyField label="Minimum order" value={min} onChange={setMin} unit="NGN" error={errors.min} />
              <MoneyField label="Maximum order" value={max} onChange={setMax} unit="NGN" error={errors.max} />
            </div>
            <div className="mt-4"><MoneyField label="Total amount available for this offer" prefix="" value={avail} onChange={setAvail} unit={d.asset} error={errors.avail} hint={`You hold ${usdtFmt(wallet.usdt)} USDT available. ${usdtFmt(wallet.usdtReserved)} USDT is already reserved against other orders.`} /></div>
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-surface-3">
              <m.span className="h-full bg-gold" animate={{ width: `${pctA}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
              <m.span className="h-full bg-green" animate={{ width: `${pctR}%` }} />
            </div>
            <div className="mt-2.5 flex gap-5 text-[11px] text-ink-3"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-gold" />{usdtFmt(draft.available)} allocated to this offer</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-green" />{usdtFmt(wallet.usdtReserved)} reserved elsewhere</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-surface-3 ring-1 ring-line-strong" />Unallocated</span></div>
          </Panel>

          <Panel title="Payment methods you accept" sub="Choose up to three" bodyClass="space-y-3">
            {methods.map(({ k, I, sub, ok }) => {
              const on = d.methods.includes(k)
              return (
                <button key={k} disabled={!ok} onClick={() => toggleMethod(k)} className={cn('flex w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-all disabled:opacity-50', on ? 'border-gold bg-gold/[0.08]' : 'border-line bg-surface-2 hover:border-line-strong')}>
                  <IconBox icon={I} solid={on} tone="neutral" size={34} />
                  <span className="flex-1"><span className="block font-display text-[15px] font-semibold">{k}</span><span className="text-xs text-ink-3">{sub}</span></span>
                  <span className={cn('grid size-5 place-items-center rounded-[5px] border', on ? 'border-gold bg-gold text-on-gold' : 'border-line-strong')}>{on && <Check className="size-3.5" strokeWidth={3} />}</span>
                </button>
              )
            })}
            {errors.methods && <p className="text-xs text-red">{errors.methods}</p>}
          </Panel>

          <Panel title="Payment window & terms">
            <div className="grid grid-cols-4 gap-3">
              {[15, 30, 45, 60].map((w) => <button key={w} onClick={() => setD((x) => ({ ...x, window: w }))} className={cn('h-10 rounded-[10px] border text-sm font-semibold transition-colors', d.window === w ? 'border-gold bg-gold/[0.08] text-gold' : 'border-line bg-surface-2 text-ink-2 hover:text-ink')}>{w} min</button>)}
            </div>
            <p className="mt-5 mb-2 text-[13px] text-ink-2">Terms shown to buyers before they order</p>
            <textarea value={d.terms} onChange={(e) => setD((x) => ({ ...x, terms: e.target.value }))} rows={3} maxLength={400} className="w-full resize-none rounded-[10px] border border-line bg-surface-2 p-4 text-sm outline-none focus:border-gold" />
            <p className="mt-1 text-right text-[11px] text-ink-3">{d.terms.length}/400</p>
          </Panel>
        </div>
        <div className="space-y-5">
          <div className="sticky top-24 space-y-5">
            <OfferPreview d={draft} live />
            <Notice tone="gold" icon={Lock} title="Publishing does not reserve anything">USDT is only moved into reservation when a buyer actually opens an order. Until then it stays available to you.</Notice>
            <Button block size="lg" icon={ArrowRight} disabled={!valid} className="group" onClick={() => { saveDraft(draft); setReview(true) }}>Review &amp; publish<Shine /></Button>
            <Button block variant="ghost" onClick={() => { saveDraft(draft); nav('/p2p/offers/new') }}>Back</Button>
          </div>
        </div>
      </div>

      <Modal open={review} onClose={() => !busy && setReview(false)} width={540}>
        <Stepper steps={OFFER_STEPS} current={2} />
        <h3 className="font-display text-[22px] font-bold">Publish this offer?</h3>
        <p className="mt-1.5 text-sm text-ink-2">Buyers will be able to open orders against it immediately. You can pause it at any time.</p>
        <div className="mt-5 rounded-[12px] border border-line bg-surface-2 px-4 py-1">
          <Row label="Type" value={`${selling ? 'Sell' : 'Buy'} ${d.asset} for NGN`} />
          <Row label="Rate" value={`${ngn(eff)} / ${d.asset}${d.rateMode === 'float' ? ' (floating)' : ''}`} valueClass="text-gold" />
          <Row label="Limits" value={`${ngn(draft.min, 0)} – ${ngn(draft.max, 0)}`} />
          <Row label="Available" value={`${usdtFmt(draft.available)} ${d.asset}`} />
          <Row label="Methods" value={draft.methods.join(', ')} />
          <Row label="Payment window" value={`${d.window} minutes`} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setReview(false)} disabled={busy}>Edit</Button><Button icon={Rocket} loading={busy} onClick={publish}>Publish offer</Button></div>
      </Modal>
      <SuccessDialog open={done} onClose={() => nav('/p2p/orders')} title="Your offer is live"
        actions={<><Button block icon={ListChecks} onClick={() => nav('/p2p/orders')}>Go to my orders</Button><Button block variant="ghost" onClick={() => nav('/p2p')}>Back to marketplace</Button></>}>
        Buyers can now see your {d.asset} offer at {ngn(eff)}. When one opens an order, {selling ? 'the matching amount is reserved from your balance automatically' : 'the seller’s crypto is reserved for you'}.
      </SuccessDialog>
    </div>
  )
}

import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { toast } from 'sonner'
import { ArrowRight, Camera, ChevronDown, DollarSign, Gift, Loader2, ShieldCheck, X } from 'lucide-react'
import { MBottomAction, MHeader, MLabel, MSheet, MSwitch } from '@/components/mobile'
import { useCountdown } from '@/components/ui'
import { mBtn } from '@/m/p2p/shared'
import { OfferProgress } from '@/m/p2p/CreateOffer'
import { useTitle } from '@/store/shell'
import { useServices, BRANDS, COUNTRIES, brandBy } from '@/store/services'
import { mmss, ngn, sleep } from '@/lib/utils'
import { PickList } from '@/m/bills/shared'
import { BrandMark } from './Hub'

/** M42.3 — Sell gift card (step 1 of 3) */
export default function GiftSell() {
  useTitle('Sell gift card')
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const sellGift = useServices((s) => s.sellGift)
  const [brand, setBrand] = useState(brandBy(sp.get('brand') ?? 'Amazon').id)
  const [country, setCountry] = useState(COUNTRIES[0]!)
  const [form, setForm] = useState<'E-code' | 'Physical'>('E-code')
  const [usd, setUsd] = useState(200)
  const [proof, setProof] = useState<{ name: string; url: string } | null>(null)
  const [pick, setPick] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lockAt, setLockAt] = useState(() => Date.now() + 10 * 60_000)
  const left = useCountdown(lockAt)
  const file = useRef<HTMLInputElement>(null)
  const b = brandBy(brand)
  const rate = country === 'United States' ? b.sell : Math.round(b.sell * 0.93)
  const receive = usd * rate

  const submit = async () => {
    if (usd < 25) return toast.error('Minimum card value is $25')
    if (!proof) return toast.error('Add a photo of the card or code', { description: 'A clear image helps the verifier approve it faster.' })
    if (left === 0) { setLockAt(Date.now() + 10 * 60_000); return toast('Rate refreshed', { description: 'The 10-minute lock expired, so we fetched a new rate.' }) }
    setBusy(true)
    await sleep(900)
    const o = sellGift({ brand: b.id, country, form, usd, rate })
    nav(`/giftcards/orders/${o.id}`, { replace: true })
  }

  return (
    <div>
      <MHeader title="Sell gift card" back="/giftcards?mode=sell" />
      <OfferProgress step={0} label="Card details" />

      <MLabel>Brand and country</MLabel>
      <button type="button" onClick={() => setPick(true)} className="flex h-12 w-full items-center gap-3 rounded-[14px] border border-line-strong bg-surface px-3.5 text-left">
        <Gift className="size-[18px] text-ink-3" /><span className="flex-1 text-[15px] font-medium">{b.id} · {country}</span><ChevronDown className="size-4 text-ink-3" />
      </button>
      <div className="mt-3"><MSwitch options={[{ value: 'E-code', label: 'E-code' }, { value: 'Physical', label: 'Physical' }]} value={form} onChange={setForm} /></div>

      <MLabel className="mt-4">Card value (USD)</MLabel>
      <label className="flex h-12 items-center gap-3 rounded-[14px] border border-gold/70 bg-surface px-3.5">
        <DollarSign className="size-[18px] text-ink-3" />
        <input inputMode="decimal" aria-label="Card value in dollars" value={usd ? usd.toFixed(2) : ''} placeholder="0.00"
          onChange={(e) => setUsd(Math.min(2000, Number(e.target.value.replace(/[^\d]/g, '')) / 100 || 0))} className="min-w-0 flex-1 bg-transparent text-[16px] outline-none" />
      </label>

      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setProof({ name: f.name, url: URL.createObjectURL(f) }); e.target.value = '' }} />
      <AnimatePresence mode="wait" initial={false}>
        {proof ? (
          <m.div key="p" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="relative mt-3 overflow-hidden rounded-[16px] border border-green/40">
            <img src={proof.url} alt="Gift card upload preview" className="h-[120px] w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-3 py-1.5 text-xs text-white">{proof.name}</span>
            <button type="button" aria-label="Remove image" onClick={() => setProof(null)} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/60 text-white"><X className="size-4" /></button>
          </m.div>
        ) : (
          <m.button key="u" type="button" onClick={() => file.current?.click()} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="mt-3 flex w-full flex-col items-center gap-1.5 rounded-[16px] border border-dashed border-line-strong bg-surface py-5 active:bg-surface-2">
            <Camera className="size-6 text-gold" />
            <span className="text-[14px] font-semibold">Upload card image or code</span>
            <span className="text-xs text-ink-3">Clear photo · receipt helps approval</span>
          </m.button>
        )}
      </AnimatePresence>

      <div className="mt-3 flex items-end justify-between rounded-[16px] border border-line bg-[image:var(--hero-card)] p-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">YOU RECEIVE</p>
          <m.p key={receive} initial={{ opacity: 0.4, y: -3 }} animate={{ opacity: 1, y: 0 }} className="mt-1 font-display text-[26px] font-bold num">{ngn(receive, 0)}</m.p>
        </div>
        <div className="text-right">
          <p className="font-mono text-[13px] font-semibold text-gold">{ngn(rate, 0)} / $1</p>
          <p className="font-mono text-[11px] text-ink-3">{left ? `locked ${mmss(left)}` : 'rate expired'}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-3 rounded-[14px] border border-gold/30 bg-gold/[0.06] p-3.5 text-[13px] leading-snug text-gold">
        <ShieldCheck className="mt-px size-4 shrink-0" />Escrow protected. The buyer’s naira is reserved by our authorised financial partner until your card is verified.
      </div>

      <MBottomAction>
        <button type="button" onClick={submit} disabled={busy} className={mBtn.gold}>{busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}{busy ? 'Submitting…' : 'Submit for verification'}</button>
      </MBottomAction>

      <MSheet open={pick} onClose={() => setPick(false)} title="Brand and country">
        <div className="mb-3 flex flex-wrap gap-2">
          {COUNTRIES.map((c) => <button key={c} type="button" onClick={() => setCountry(c)} className={'h-8 rounded-full border px-3 text-[12.5px] ' + (c === country ? 'border-gold/70 bg-gold/10 text-gold' : 'border-line-strong text-ink-2')}>{c}</button>)}
        </div>
        <PickList items={BRANDS.map((x) => x.id)} value={b.id} onPick={(v) => { setBrand(v); setPick(false) }}
          render={(v) => <span className="flex items-center gap-3"><BrandMark id={v} size={30} />{v}<span className="ml-auto mr-3 text-xs text-ink-3">{ngn(brandBy(v).sell, 0)}/$</span></span>} />
      </MSheet>
    </div>
  )
}

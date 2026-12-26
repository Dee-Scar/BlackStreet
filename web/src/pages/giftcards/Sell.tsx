import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Clock, CreditCard, DollarSign, FileCheck2, Gift, Globe, Hash, ImagePlus, ReceiptText, Save, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useServices, BRANDS, COUNTRIES, brandBy } from '@/store/services'
import { BackLink, Button, Checkbox, Row, Select, useCountdown } from '@/components/ui'
import { cn, mmss, ngn, sleep } from '@/lib/utils'

type Up = { name: string; kb: number; url?: string }
type SellDraft = { brand: string; country: string; form: 'E-code' | 'Physical'; usd: string; code: string }
const DRAFT_KEY = 'blackstreet-gift-sell-draft'
const loadDraft = (): Partial<SellDraft> => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? '{}') } catch { return {} } }

function Drop({ file, onPick, onClear, icon: Icon, title, hint }: { file: Up | null; onPick: () => void; onClear: () => void; icon: typeof ImagePlus; title: string; hint: string }) {
  return (
    <div className={cn('relative flex h-[130px] flex-col items-center justify-center rounded-[14px] border text-center transition-colors', file ? 'border-green/60 bg-green/[0.05]' : 'border-dashed border-line-strong hover:border-gold/50')}>
      <button type="button" onClick={onPick} className="absolute inset-0" aria-label={file ? `Replace ${file.name}` : title} />
      {file ? <FileCheck2 className="size-6 text-green" /> : <Icon className="size-6 text-gold" />}
      <p className="mt-2 max-w-[90%] truncate font-display text-[14px] font-semibold">{file ? file.name : title}</p>
      <p className="mt-0.5 text-xs text-ink-3">{file ? `Uploaded · ${file.kb >= 1024 ? (file.kb / 1024).toFixed(1) + ' MB' : file.kb + ' KB'}` : hint}</p>
      {file && <button type="button" onClick={onClear} aria-label={`Remove ${file.name}`} className="absolute top-2 right-2 z-10 grid size-7 place-items-center rounded-full bg-surface-3 text-ink-3 hover:text-ink"><X className="size-3.5" /></button>}
    </div>
  )
}

/** 15.2 — Gift cards · Sell a card (desktop) */
export default function GiftSellDesktop() {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const sellGift = useServices((s) => s.sellGift)
  const [saved] = useState(loadDraft)
  const [brand, setBrand] = useState(brandBy(sp.get('brand') ?? saved.brand ?? 'Amazon').id)
  const [country, setCountry] = useState(saved.country ?? COUNTRIES[0]!)
  const [form, setForm] = useState<'E-code' | 'Physical'>(saved.form ?? 'E-code')
  const [usd, setUsd] = useState(saved.usd ?? '200.00')
  const [code, setCode] = useState(saved.code ?? '')
  const [front, setFront] = useState<Up | null>(null)
  const [receipt, setReceipt] = useState<Up | null>(null)
  const [mine, setMine] = useState(false)
  const [busy, setBusy] = useState(false)
  const [lockAt, setLockAt] = useState(() => Date.now() + 10 * 60_000)
  const left = useCountdown(lockAt)
  const fIn = useRef<HTMLInputElement>(null)
  const rIn = useRef<HTMLInputElement>(null)
  const b = brandBy(brand)
  const short = country === 'United States' ? 'USA' : country
  useTitle('Sell gift card', `${b.id} ${short} · escrow protected`)
  const value = Number(usd.replace(/[^\d.]/g, '')) || 0
  const rate = country === 'United States' ? b.sell : Math.round(b.sell * 0.93)
  const receive = value * rate
  const pickFile = (set: (u: Up) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) set({ name: f.name, kb: Math.max(1, Math.round(f.size / 1024)) }) }

  const submit = async () => {
    if (value < 25) return toast.error('Minimum card value is $25')
    if (value > 2000) return toast.error('Maximum card value is $2,000')
    if (form === 'E-code' && code.replace(/[^A-Z0-9]/gi, '').length < 10 && !front) return toast.error('Enter the card code or upload a photo of it')
    if (form === 'Physical' && !front) return toast.error('Upload a photo of the card front')
    if (!mine) return toast.error('Confirm the card is yours and unused')
    if (left === 0) { setLockAt(Date.now() + 10 * 60_000); return toast('Rate refreshed', { description: 'The 10-minute lock expired, so we fetched a new rate.' }) }
    setBusy(true); await sleep(1000)
    const o = sellGift({ brand: b.id, country, form, usd: value, rate })
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* storage unavailable */ }
    toast.success('Card submitted for verification', { description: `${ngn(o.ngn, 0)} is reserved in escrow.` })
    nav(`/giftcards/orders/${o.id}`, { replace: true })
  }

  return (
    <div>
      <BackLink to="/giftcards">Back to gift cards</BackLink>
      <input ref={fIn} type="file" accept="image/*,.pdf" className="hidden" onChange={pickFile(setFront)} />
      <input ref={rIn} type="file" accept="image/*,.pdf" className="hidden" onChange={pickFile(setReceipt)} />
      <div className="split grid grid-cols-[minmax(0,1fr)_400px] gap-6">
        <section className="card self-start p-7">
          <h2 className="font-display text-[24px] font-bold">Tell us about the card</h2>
          <p className="mt-1 text-sm text-ink-3">We verify the balance with the brand before escrow releases your naira.</p>
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-6">
            <div><p className="mb-2 text-[13px] font-medium text-ink-2">Brand</p><Select value={brand} onChange={setBrand} options={BRANDS.map((x) => x.id)} icon={Gift} /></div>
            <div><p className="mb-2 text-[13px] font-medium text-ink-2">Country</p><Select value={country} onChange={setCountry} options={COUNTRIES} icon={Globe} /></div>
            <div><p className="mb-2 text-[13px] font-medium text-ink-2">Card type</p><Select value={form} onChange={setForm} options={['E-code', 'Physical'] as const} icon={CreditCard} /></div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-2">Card value (USD)</p>
              <label className="flex h-11 items-center gap-2.5 rounded-[10px] border border-gold/60 bg-surface-2 px-3.5">
                <DollarSign className="size-4 text-gold" />
                <input value={usd} inputMode="decimal" aria-label="Card value in dollars" onChange={(e) => setUsd(e.target.value.replace(/[^\d.]/g, ''))} onBlur={() => setUsd(value ? value.toFixed(2) : '')} className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
              </label>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-medium text-ink-2">Card code {form === 'Physical' && <span className="text-ink-3">(optional)</span>}</p>
              <label className="flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3.5 focus-within:border-gold/60">
                <Hash className="size-4 text-ink-3" />
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24))} placeholder={`${b.ini.toUpperCase()}-XXXX-XXXX-XXXX`} aria-label="Card code" className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-ink-3" />
              </label>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Drop file={front} onPick={() => fIn.current?.click()} onClear={() => setFront(null)} icon={ImagePlus} title="Upload card front" hint={form === 'Physical' ? 'Required · clear photo' : 'Or a screenshot of the code'} />
            <Drop file={receipt} onPick={() => rIn.current?.click()} onClear={() => setReceipt(null)} icon={ReceiptText} title="Purchase receipt" hint="Optional — speeds up approval" />
          </div>
        </section>

        <div className="space-y-4">
          <section className="card gold-glow border-gold/50 bg-[image:var(--hero-card)] px-5 pt-5 pb-3">
            <div className="flex items-center justify-between"><p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">YOU RECEIVE</p><span className={cn('flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold', left < 60 ? 'bg-red/12 text-red' : 'bg-gold/12 text-gold')}><Clock className="size-3" />Rate locked {mmss(left)}</span></div>
            <p className="mt-3 border-b border-line pb-4 font-display text-[34px] font-bold num">{ngn(receive)}</p>
            <Row label="Card value" value={`$${value.toFixed(2)}`} />
            <Row label="Rate" value={`${ngn(rate, 0)} / $1`} valueClass="font-mono text-gold" />
            <Row label="Platform fee" value="₦0.00" valueClass="text-green" />
          </section>
          <div className="flex gap-3 rounded-[14px] border border-gold/30 bg-gold/[0.07] p-4">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-gold" />
            <div><p className="font-display text-[15px] font-semibold text-gold">Escrow protected</p><p className="mt-1 text-[13px] leading-relaxed text-gold/85">The buyer’s naira is reserved by an appropriately authorised financial partner before verification starts. If the card fails, nothing is taken from you and the buyer is refunded. Simulated in this prototype.</p></div>
          </div>
          <Checkbox checked={mine} onChange={setMine}>I confirm this card is mine, unused, and not reported stolen.</Checkbox>
          <Button block size="lg" icon={ArrowRight} loading={busy} disabled={busy} onClick={submit}>{busy ? 'Submitting…' : 'Submit for verification'}</Button>
          <Button block variant="outline" icon={Save} onClick={() => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ brand, country, form, usd, code } satisfies SellDraft)); toast.success('Draft saved', { description: 'Card details are kept in this browser. Photos need re-uploading.' }) } catch { toast.error('Couldn’t save the draft in this browser') } }}>Save as draft</Button>
        </div>
      </div>
    </div>
  )
}

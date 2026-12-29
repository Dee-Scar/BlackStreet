import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CircleCheck, Hash, Loader2, ShieldCheck, ToggleLeft, TriangleAlert, Wallet, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices, DISCOS, TARIFF, BILL_FEE, lookupBiller } from '@/store/services'
import { BackLink, Button, Checkbox, Modal, OtpInput, Row, Select } from '@/components/ui'
import { cn, ngn, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { withPin } from '@/lib/liveMoney'

const fmtMeter = (v: string) => v.replace(/\D/g, '').slice(0, 11).replace(/^(\d{0,4})(\d{0,4})(\d{0,3}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '))
const PRESETS = [5000, 10000, 18000, 25000, 50000]

/** 14.2 — Bills · Pay a bill (Electricity), desktop */
export default function ElectricityDesktop() {
  const nav = useNavigate()
  const [sp] = useSearchParams()
  const available = useApp((s) => s.wallet.available)
  const setDraft = useServices((s) => s.setDraft)
  const payBill = useServices((s) => s.payBill)
  const saveBeneficiary = useServices((s) => s.saveBeneficiary)
  const [disco, setDisco] = useState(DISCOS.find((d) => d.startsWith(sp.get('disco') ?? '§')) ?? DISCOS[0]!)
  const [type, setType] = useState<'Prepaid' | 'Postpaid'>('Prepaid')
  const [meter, setMeter] = useState(fmtMeter(sp.get('meter') ?? ''))
  const [holder, setHolder] = useState('')
  const [checking, setChecking] = useState(false)
  const [amount, setAmount] = useState(Number(sp.get('amt')) || 18000)
  const [save, setSave] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pinOpen, setPinOpen] = useState(false)
  const [pin, setPin] = useState('')
  const pinSet = useApp((s) => s.user.pinSet)
  const payBillLive = useServices((s) => s.payBillLive)
  const payLive = async () => {
    setBusy(true)
    try {
      const r = await withPin(pin, (p) => payBillLive(p))
      if (save) saveBeneficiary(r)
      setPinOpen(false)
      toast.success(r.status === 'processing' ? 'Payment processing' : type === 'Prepaid' ? 'Token issued' : 'Payment received', { description: `${ngn(amount, 0)} to ${provider}.` })
      nav(`/bills/receipt/${r.id}`, { replace: true })
    } catch (e) { toast.error('Payment failed', { description: e instanceof Error ? e.message : String(e) }); setPin('') }
    setBusy(false)
  }
  const provider = disco.split(' (')[0]!
  useTitle('Electricity', `${provider} · ${type.toLowerCase()} meter ${type === 'Prepaid' ? 'top-up' : 'payment'}`)
  const fee = BILL_FEE('electricity', amount)
  const total = amount + fee
  const kwh = amount / TARIFF

  useEffect(() => {
    setHolder('')
    if (meter.replace(/\D/g, '').length < 10) return
    setChecking(true)
    const t = setTimeout(() => { void lookupBiller('electricity', provider, meter, type).then((h) => { setHolder(h); setChecking(false) }) }, 600)
    return () => clearTimeout(t)
  }, [meter, disco])

  const pay = async () => {
    if (!holder) return toast.error('Enter a valid meter number', { description: 'We confirm the account name with the disco first.' })
    if (amount < 1000) return toast.error('Minimum purchase is ₦1,000')
    if (total > available) return toast.error('Not enough in your NGN wallet', { description: `You need ${ngn(total - available)} more.`, action: { label: 'Add funds', onClick: () => nav('/wallet/deposit') } })
    if (LIVE) { setDraft({ cat: 'electricity', provider, plan: type, account: meter, holder, amount, fee, units: type === 'Prepaid' ? `${kwh.toFixed(1)} kWh` : undefined }); setPin(''); setPinOpen(true); return }
    setBusy(true)
    setDraft({ cat: 'electricity', provider, plan: type, account: meter, holder, amount, fee, units: type === 'Prepaid' ? `${kwh.toFixed(1)} kWh` : undefined })
    await sleep(1200)
    const r = payBill()
    if (!r) { setBusy(false); return }
    if (save) saveBeneficiary(r)
    toast.success(type === 'Prepaid' ? 'Token issued' : 'Payment received', { description: `${ngn(amount, 0)} to ${provider}.` })
    nav(`/bills/receipt/${r.id}`, { replace: true })
  }

  return (
    <div>
      <BackLink to="/bills">Back to bills</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <section className="card self-start p-7">
          <h2 className="font-display text-[24px] font-bold">{type === 'Prepaid' ? 'Buy prepaid units' : 'Pay postpaid bill'}</h2>
          <p className="mt-1 text-sm text-ink-3">We validate the meter with the disco before you pay.</p>
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-line pt-6">
            <div><p className="mb-2 text-[13px] font-medium text-ink-2">Distribution company</p><Select value={disco} onChange={setDisco} options={DISCOS} icon={Zap} /></div>
            <div><p className="mb-2 text-[13px] font-medium text-ink-2">Meter type</p><Select value={type} onChange={setType} options={['Prepaid', 'Postpaid'] as const} icon={ToggleLeft} /></div>
          </div>
          <p className="mt-4 mb-2 text-[13px] font-medium text-ink-2">Meter number</p>
          <label className={cn('flex h-11 items-center gap-3 rounded-[10px] border bg-surface-2 px-3.5 transition-colors', holder ? 'border-gold/60' : 'border-line focus-within:border-gold/60')}>
            <Hash className="size-4 text-ink-3" />
            <input value={meter} onChange={(e) => setMeter(fmtMeter(e.target.value))} inputMode="numeric" placeholder="11-digit meter number" aria-label="Meter number" className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none placeholder:font-sans placeholder:text-ink-3" />
            {checking ? <Loader2 className="size-4 animate-spin text-ink-3" /> : holder ? <CircleCheck className="size-4 text-green" /> : null}
          </label>
          {holder && (
            <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-green/30 bg-green/[0.08] px-4 py-3">
              <CircleCheck className="size-4 shrink-0 text-green" />
              <div><p className="font-display text-[15px] font-semibold text-green">{holder}</p><p className="text-xs text-green/80">12 Bourdillon Road, Ikoyi, Lagos · Tariff Band A</p></div>
            </div>
          )}
          <p className="mt-5 mb-2 text-[13px] font-medium text-ink-2">Amount</p>
          <label className="flex h-14 items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4 focus-within:border-gold/60">
            <span className="font-display text-xl font-bold text-ink-3">₦</span>
            <input value={amount ? amount.toLocaleString() : ''} onChange={(e) => setAmount(Math.min(1_000_000, Number(e.target.value.replace(/\D/g, '')) || 0))} inputMode="numeric" aria-label="Amount" placeholder="0" className="min-w-0 flex-1 bg-transparent font-display text-[22px] font-bold outline-none" />
            {type === 'Prepaid' && <span className="font-mono text-xs text-gold">≈ {kwh.toFixed(1)} kWh</span>}
          </label>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {PRESETS.map((p) => <button key={p} type="button" onClick={() => setAmount(p)} className={cn('h-10 rounded-full border text-[13px] font-semibold transition-colors', amount === p ? 'border-gold/70 bg-gold/[0.08] text-gold' : 'border-line-strong bg-surface text-ink-2 hover:border-ink-3')}>{ngn(p, 0)}</button>)}
          </div>
          <Checkbox className="mt-5" checked={save} onChange={setSave}>Save this meter as a beneficiary for next time</Checkbox>
        </section>

        <div className="space-y-4">
          <section className="card px-5 pt-4 pb-3">
            <h3 className="border-b border-line pb-3 font-display text-[16px] font-semibold">Payment summary</h3>
            <Row label="Biller" value={provider} />
            <Row label="Meter" value={meter || '—'} valueClass="font-mono" />
            <Row label="Amount" value={ngn(amount)} />
            <Row label="Convenience fee" value={ngn(fee)} />
            {type === 'Prepaid' && <Row label="Estimated units" value={`${kwh.toFixed(1)} kWh`} />}
            <div className="mt-1 border-t border-line pt-2"><Row label={<span className="font-semibold text-ink">Total</span>} value={ngn(total)} strong valueClass="text-gold" /></div>
          </section>
          <section className="card flex items-center gap-3 p-4">
            <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-gold"><Wallet className="size-[18px]" /></span>
            <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold tracking-[0.12em] text-ink-3">PAY FROM</p><p className="text-sm font-semibold">NGN wallet</p><p className="text-xs text-ink-3">{ngn(available)} available{LIVE ? '' : ' · simulated'}</p></div>
          </section>
          <div className="flex gap-3 rounded-[14px] border border-amber/30 bg-amber/[0.07] px-4 py-3 text-[13px] leading-relaxed text-amber"><TriangleAlert className="mt-0.5 size-4 shrink-0" />Check the meter number carefully. Tokens cannot be reversed once the disco issues them.</div>
          <Button block size="lg" icon={ShieldCheck} loading={busy} disabled={busy || !holder || amount < 1000} onClick={pay}>{busy ? 'Paying…' : `Pay ${ngn(total)}`}</Button>
          <Button block variant="outline" onClick={() => nav('/bills')}>Cancel</Button>
        </div>
      </div>
      <Modal open={pinOpen} onClose={() => !busy && setPinOpen(false)} width={420}>
        <div className="text-center">
          <h3 className="font-display text-xl font-bold">Pay {ngn(total)}</h3>
          <p className="mt-1 text-sm text-ink-2">{pinSet ? 'Enter your 4-digit transaction PIN.' : 'Create a 4-digit transaction PIN — you’ll use it for every payment.'}</p>
          <div className="mt-5 flex justify-center"><OtpInput length={4} value={pin} onChange={setPin} mask autoFocus size={52} /></div>
          <Button block className="mt-6" loading={busy} disabled={pin.length < 4} onClick={payLive}>Confirm payment</Button>
        </div>
      </Modal>
    </div>
  )
}

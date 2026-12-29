import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, Hash, Loader2, Zap } from 'lucide-react'
import { toast } from 'sonner'
import { MBottomAction, MHeader, MLabel, MSheet, MSwitch } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useServices, DISCOS, TARIFF, BILL_FEE, lookupBiller } from '@/store/services'
import { BField, BigAmount, NameMatch, Note, PickList, Presets } from './shared'

const fmtMeter = (v: string) => v.replace(/\D/g, '').slice(0, 11).replace(/^(\d{0,4})(\d{0,4})(\d{0,3}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '))

/** M41.3 — Electricity */
export default function Electricity() {
  useTitle('Electricity')
  const nav = useNavigate()
  const setDraft = useServices((s) => s.setDraft)
  const [disco, setDisco] = useState(DISCOS[0]!)
  const [pick, setPick] = useState(false)
  const [type, setType] = useState<'Prepaid' | 'Postpaid'>('Prepaid')
  const [meter, setMeter] = useState('')
  const [holder, setHolder] = useState('')
  const [checking, setChecking] = useState(false)
  const [amount, setAmount] = useState(18000)
  const kwh = amount / TARIFF

  useEffect(() => {
    setHolder('')
    if (meter.replace(/\D/g, '').length < 10) return
    setChecking(true)
    const t = setTimeout(() => { void lookupBiller('electricity', disco.split(' (')[0]!, meter, type).then((h) => { setHolder(h); setChecking(false) }) }, 600)
    return () => clearTimeout(t)
  }, [meter, disco])

  const go = () => {
    if (!holder) return toast.error('Enter a valid meter number', { description: 'We need to confirm the account name first.' })
    if (amount < 1000) return toast.error('Minimum purchase is ₦1,000')
    setDraft({ cat: 'electricity', provider: disco.split(' (')[0]!, plan: type, account: meter, holder, amount, fee: BILL_FEE('electricity', amount), units: type === 'Prepaid' ? `${kwh.toFixed(1)} kWh` : undefined })
    nav('/bills/review')
  }

  return (
    <div>
      <MHeader title="Electricity" back="/bills" />
      <MLabel>Distribution company</MLabel>
      <button type="button" onClick={() => setPick(true)} className="flex h-12 w-full items-center gap-3 rounded-[14px] border border-line-strong bg-surface px-3.5 text-left">
        <Zap className="size-[18px] text-ink-3" /><span className="flex-1 text-[15px] font-medium">{disco}</span><ChevronDown className="size-4 text-ink-3" />
      </button>
      <div className="mt-3"><MSwitch options={[{ value: 'Prepaid', label: 'Prepaid' }, { value: 'Postpaid', label: 'Postpaid' }]} value={type} onChange={setType} /></div>

      <BField className="mt-4" label="Meter number" icon={Hash} inputMode="numeric" placeholder="11-digit meter number" value={meter} onChange={(e) => setMeter(fmtMeter(e.target.value))} active={!!holder}
        right={checking ? <Loader2 className="size-4 animate-spin text-ink-3" /> : null} />
      <NameMatch name={holder} sub="12 Bourdillon Road, Ikoyi · Band A" />

      <MLabel className="mt-4">Amount</MLabel>
      <BigAmount value={amount} onChange={setAmount} hint={type === 'Prepaid' ? <span className="font-mono text-[11px] text-ink-3">≈ {kwh.toFixed(1)} kWh</span> : null} />
      <Presets values={[5000, 10000, 18000, 25000]} value={amount} onPick={setAmount} />
      <Note className="mt-4">{type === 'Prepaid' ? 'Your prepaid token appears here and in SMS the moment payment clears.' : 'Postpaid payments reflect on your next bill within 24 hours.'}</Note>

      <MBottomAction>
        <button type="button" onClick={go} className={mBtn.gold}><ArrowRight className="size-[18px]" />Continue</button>
      </MBottomAction>
      <MSheet open={pick} onClose={() => setPick(false)} title="Distribution company">
        <PickList items={DISCOS} value={disco} onPick={(d) => { setDisco(d); setPick(false) }} />
      </MSheet>
    </div>
  )
}

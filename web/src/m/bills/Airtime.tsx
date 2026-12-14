import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Contact, Phone } from 'lucide-react'
import { toast } from 'sonner'
import { MBottomAction, MHeader, MLabel, MSwitch } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices, NETWORKS, DATA_PLANS, BILL_FEE } from '@/store/services'
import { cn, ngn } from '@/lib/utils'
import { BField, BigAmount, Presets, Tile } from './shared'

const guessNetwork = (p: string) => {
  const d = p.replace(/\D/g, '').slice(0, 4)
  if (/^(0803|0806|0703|0706|0813|0816|0810|0814|0903|0906|0913)/.test(d)) return 'MTN'
  if (/^(0802|0808|0708|0812|0701|0902|0901|0907|0912)/.test(d)) return 'Airtel'
  if (/^(0805|0807|0705|0815|0811|0905|0915)/.test(d)) return 'Glo'
  if (/^(0809|0818|0817|0909|0908)/.test(d)) return '9mobile'
  return null
}
const fmtPhone = (p: string) => p.replace(/\D/g, '').slice(0, 11).replace(/^(\d{4})(\d{0,3})(\d{0,4}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '))

/** M41.2 — Airtime & Data */
export default function Airtime() {
  const [sp] = useSearchParams()
  const [tab, setTab] = useState<'airtime' | 'data'>(sp.get('tab') === 'data' ? 'data' : 'airtime')
  useTitle(tab === 'data' ? 'Buy data' : 'Buy airtime')
  const nav = useNavigate()
  const myPhone = useApp((s) => s.user.phone)
  const setDraft = useServices((s) => s.setDraft)
  const [net, setNet] = useState('MTN')
  const [phone, setPhone] = useState(fmtPhone(myPhone.replace(/^\+234\s?/, '0')))
  const [amount, setAmount] = useState(2000)
  const [plan, setPlan] = useState(DATA_PLANS[2]!.id)
  const recents = [
    { l: 'Me', p: fmtPhone(myPhone.replace(/^\+234\s?/, '0')) },
    { l: 'Mum', p: '0806 512 4471' },
    { l: 'Shop', p: '0701 993 2210' },
  ]
  const setNumber = (p: string) => { setPhone(fmtPhone(p)); const g = guessNetwork(p); if (g) setNet(g) }
  const price = tab === 'data' ? DATA_PLANS.find((x) => x.id === plan)!.price : amount
  const ok = phone.replace(/\D/g, '').length === 11 && price >= 50

  const go = () => {
    if (!ok) return toast.error(phone.replace(/\D/g, '').length !== 11 ? 'Enter an 11-digit phone number' : 'Minimum is ₦50')
    const p = DATA_PLANS.find((x) => x.id === plan)!
    setDraft({ cat: tab, provider: net, plan: tab === 'data' ? `Data · ${p.label}` : 'Airtime', account: phone, amount: price, fee: BILL_FEE(tab, price) })
    nav('/bills/review')
  }

  return (
    <div>
      <MHeader title="Airtime & Data" back="/bills" />
      <MSwitch options={[{ value: 'airtime', label: 'Airtime' }, { value: 'data', label: 'Data' }]} value={tab} onChange={setTab} />

      <MLabel className="mt-4">Network</MLabel>
      <div className="grid grid-cols-4 gap-2.5">
        {NETWORKS.map((n) => (
          <Tile key={n.id} on={net === n.id} onClick={() => setNet(n.id)}>
            <span className="grid size-9 place-items-center rounded-full text-[12px] font-bold" style={{ background: n.bg, color: n.fg }}>{n.ini}</span>
            <span className={cn(net === n.id && 'font-semibold')}>{n.id}</span>
          </Tile>
        ))}
      </div>

      <BField className="mt-4" label="Phone number" icon={Phone} inputMode="tel" value={phone} onChange={(e) => setNumber(e.target.value)} active
        right={<button type="button" aria-label="Pick from contacts" onClick={() => toast('Contacts need the mobile app', { description: 'Tap a recent number below instead.' })} className="text-ink-3"><Contact className="size-[18px]" /></button>} />
      <div className="mt-2.5 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {recents.map((r) => (
          <button key={r.l} type="button" onClick={() => setNumber(r.p)} className={cn('h-8 shrink-0 rounded-full border px-3 text-[12px]', phone === r.p ? 'border-gold/60 text-gold' : 'border-line-strong text-ink-3')}>
            {r.l} · {r.p.slice(0, 4)}…{r.p.slice(-4)}
          </button>
        ))}
      </div>

      {tab === 'airtime' ? (
        <>
          <MLabel className="mt-4">Amount</MLabel>
          <BigAmount value={amount} onChange={setAmount} hint={<span className="rounded-full bg-green/12 px-2.5 py-1 text-[11px] font-semibold text-green">2% cashback</span>} />
          <Presets values={[500, 1000, 2000, 5000]} value={amount} onPick={setAmount} />
        </>
      ) : (
        <>
          <MLabel className="mt-4">Data plan</MLabel>
          <div className="grid grid-cols-2 gap-2.5">
            {DATA_PLANS.map((p) => (
              <button key={p.id} type="button" onClick={() => setPlan(p.id)}
                className={cn('rounded-[14px] border bg-surface p-3 text-left transition-colors', plan === p.id ? 'border-gold/80 bg-gold/[0.06]' : 'border-line')}>
                <span className={cn('block font-display text-[17px] font-bold', plan === p.id && 'text-gold')}>{p.id}</span>
                <span className="block text-xs text-ink-3">{p.label.split(' · ')[1]} · {ngn(p.price, 0)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <MBottomAction>
        <button type="button" onClick={go} className={mBtn.gold}><ArrowRight className="size-[18px]" />Continue</button>
      </MBottomAction>
    </div>
  )
}

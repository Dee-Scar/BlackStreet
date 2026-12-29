import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Hash, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { MBottomAction, MHeader, MLabel } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useServices, OTHER, CAT_LABEL, BILL_FEE, lookupBiller } from '@/store/services'
import { cn } from '@/lib/utils'
import { BField, BigAmount, NameMatch, Presets } from './shared'
import { CATS } from './Hub'

type K = keyof typeof OTHER

/** Internet, betting, education and water — same flow as the designed billers. */
export default function OtherBill() {
  const { cat = '' } = useParams()
  const k = cat as K
  const cfg = OTHER[k]
  useTitle(cfg ? CAT_LABEL[k] : 'Pay bills')
  const nav = useNavigate()
  const setDraft = useServices((s) => s.setDraft)
  const [prov, setProv] = useState(cfg?.providers[0] ?? '')
  const [acct, setAcct] = useState('')
  const [holder, setHolder] = useState('')
  const [checking, setChecking] = useState(false)
  const [amount, setAmount] = useState(cfg?.presets[1] ?? 0)

  useEffect(() => {
    setHolder('')
    if (acct.replace(/\D/g, '').length < 8) return
    setChecking(true)
    const t = setTimeout(() => { void lookupBiller(k, prov, acct).then((h) => { setHolder(h); setChecking(false) }) }, 600)
    return () => clearTimeout(t)
  }, [acct, prov])

  if (!cfg) return <Navigate to="/bills" replace />
  const meta = CATS.find((c) => c.id === k)!

  const go = () => {
    if (!holder) return toast.error(`Enter a valid ${cfg.field.toLowerCase()}`)
    if (amount < 100) return toast.error('Minimum is ₦100')
    setDraft({ cat: k, provider: prov, account: acct, holder, amount, fee: BILL_FEE(k, amount) })
    nav('/bills/review')
  }

  return (
    <div>
      <MHeader title={CAT_LABEL[k]} back="/bills" />
      <MLabel>Biller</MLabel>
      <div className="grid grid-cols-2 gap-2.5">
        {cfg.providers.map((p) => (
          <button key={p} type="button" onClick={() => setProv(p)}
            className={cn('flex h-14 items-center gap-2.5 rounded-[14px] border bg-surface px-3 text-left text-[14px] font-medium transition-colors', prov === p ? 'border-gold/80 bg-gold/[0.06]' : 'border-line text-ink-2')}>
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-[9px]', meta.tone)}><meta.icon className="size-4" /></span>
            <span className="truncate">{p}</span>
          </button>
        ))}
      </div>
      <BField className="mt-4" label={cfg.field} icon={Hash} inputMode="numeric" placeholder={`Enter ${cfg.field.toLowerCase()}`} value={acct}
        onChange={(e) => setAcct(e.target.value.replace(/[^\d ]/g, '').slice(0, 14))} active={!!holder} right={checking ? <Loader2 className="size-4 animate-spin text-ink-3" /> : null} />
      <NameMatch name={holder} sub={`${prov} · verified account`} />
      <MLabel className="mt-4">Amount</MLabel>
      <BigAmount value={amount} onChange={setAmount} />
      <Presets values={cfg.presets} value={amount} onPick={setAmount} />
      <MBottomAction>
        <button type="button" onClick={go} className={mBtn.gold}><ArrowRight className="size-[18px]" />Continue</button>
      </MBottomAction>
    </div>
  )
}

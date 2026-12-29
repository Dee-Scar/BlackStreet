import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowRight, CircleCheck, Hash, Loader2, Tv } from 'lucide-react'
import { toast } from 'sonner'
import { MBottomAction, MHeader, MLabel } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useServices, CABLE, BILL_FEE, lookupBiller } from '@/store/services'
import { cn, ngn } from '@/lib/utils'
import { BField, NameMatch, Tile } from './shared'

const TONE: Record<string, string> = { DSTV: 'text-gold bg-gold/12', GOtv: 'text-green bg-green/12', Startimes: 'text-amber bg-amber/12' }
const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 10).replace(/^(\d{0,4})(\d{0,4})(\d{0,2}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '))

/** M41.4 — Cable TV */
export default function CableTv() {
  useTitle('Cable TV')
  const nav = useNavigate()
  const setDraft = useServices((s) => s.setDraft)
  const [prov, setProv] = useState('DSTV')
  const [card, setCard] = useState('')
  const [holder, setHolder] = useState('')
  const [checking, setChecking] = useState(false)
  const [pkg, setPkg] = useState(CABLE.DSTV![0]!.name)
  const plans = CABLE[prov]!
  const sel = plans.find((p) => p.name === pkg) ?? plans[0]!

  useEffect(() => {
    setHolder('')
    if (card.replace(/\D/g, '').length < 10) return
    setChecking(true)
    const t = setTimeout(() => { void lookupBiller('cable', prov, card).then((h) => { setHolder(h); setChecking(false) }) }, 600)
    return () => clearTimeout(t)
  }, [card, prov])

  const go = () => {
    if (!holder) return toast.error('Enter a valid smartcard / IUC number')
    setDraft({ cat: 'cable', provider: prov, plan: sel.name, account: card, holder, amount: sel.price, fee: BILL_FEE('cable', sel.price) })
    nav('/bills/review')
  }

  return (
    <div>
      <MHeader title="Cable TV" back="/bills" />
      <MLabel>Provider</MLabel>
      <div className="grid grid-cols-3 gap-2.5">
        {Object.keys(CABLE).map((p) => (
          <Tile key={p} on={prov === p} onClick={() => { setProv(p); setPkg(CABLE[p]![0]!.name) }} className="py-3.5">
            <span className={cn('grid size-9 place-items-center rounded-[10px]', TONE[p])}><Tv className="size-[18px]" /></span>
            <span className={cn(prov === p && 'font-semibold')}>{p}</span>
          </Tile>
        ))}
      </div>

      <BField className="mt-4" label="Smartcard / IUC number" icon={Hash} inputMode="numeric" placeholder="10-digit number" value={card} onChange={(e) => setCard(fmtCard(e.target.value))} active={!!holder}
        right={checking ? <Loader2 className="size-4 animate-spin text-ink-3" /> : holder ? <CircleCheck className="size-[18px] text-ink-3" /> : null} />
      <NameMatch name={holder && `${holder} · active until 18 Dec`} />

      <MLabel className="mt-4">Package</MLabel>
      <div className="space-y-2.5">
        {plans.map((p, i) => {
          const on = p.name === sel.name
          return (
            <m.button key={p.name} type="button" onClick={() => setPkg(p.name)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
              className={cn('flex w-full items-center gap-3 rounded-[14px] border bg-surface px-4 py-3.5 text-left transition-colors', on ? 'border-gold/80 bg-gold/[0.05]' : 'border-line')}>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{p.name}</span>
                <span className="block text-xs text-ink-3">{i === 0 ? 'Current plan' : 'Upgrade'} · 1 month</span>
              </span>
              <span className={cn('font-display text-[15px] font-bold num', on && 'text-gold')}>{ngn(p.price, 0)}</span>
              <span className={cn('grid size-5 place-items-center rounded-full border-2', on ? 'border-gold' : 'border-line-strong')}>{on && <span className="size-2.5 rounded-full bg-gold" />}</span>
            </m.button>
          )
        })}
      </div>

      <MBottomAction>
        <button type="button" onClick={go} className={mBtn.gold}><ArrowRight className="size-[18px]" />Continue</button>
      </MBottomAction>
    </div>
  )
}

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Lock } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useCrypto } from '@/data/markets'
import { MBottomAction, MHeader } from '@/components/mobile'
import { cn } from '@/lib/utils'
import { loadDraft, saveDraft, type OfferDraft } from '@/pages/p2p/offerDraft'
import { usdtFmt } from '@/pages/p2p/shared'
import { mBtn } from './shared'

/** Three-segment progress bar + caption used by both offer steps. */
export function OfferProgress({ step, label, total = 3 }: { step: number; label: string; total?: number }) {
  return (
    <div className="mb-4">
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>{Array.from({ length: total }, (_, i) => <span key={i} className={cn('h-1 rounded-full transition-colors', i <= step ? 'bg-gold' : 'bg-surface-3')} />)}</div>
      <div className="mt-2 flex justify-between text-xs"><span className="text-ink-2">{label}</span><span className="text-ink-3">Step {step + 1} of {total}</span></div>
    </div>
  )
}

const ASSETS: { k: OfferDraft['asset']; name: string; tone: string }[] = [
  { k: 'USDT', name: 'Tether · TRC-20', tone: 'text-green' },
  { k: 'BTC', name: 'Bitcoin', tone: 'text-amber' },
  { k: 'ETH', name: 'Ethereum', tone: 'text-blue' },
]

export default function MCreateOffer() {
  useTitle('Create offer')
  const nav = useNavigate()
  const usdt = useApp((s) => s.wallet.usdt)
  const holdings = useCrypto((s) => s.holdings)
  const [d, setD] = useState(loadDraft)
  const bal = (k: string) => (k === 'USDT' ? usdtFmt(usdt) : (holdings[k] ?? 0).toFixed(k === 'BTC' ? 4 : 3))

  return (
    <div>
      <MHeader back="/p2p" title="Create offer" />
      <OfferProgress step={0} label="Type and asset" />
      <p className="mb-2 text-[13px] text-ink-2">I want to</p>
      <div className="grid grid-cols-2 gap-2.5">
        {([['sell', ArrowUpRight, 'Sell crypto', 'Buyers pay you in NGN'], ['buy', ArrowDownLeft, 'Buy crypto', 'You pay buyers in NGN']] as const).map(([k, I, t, sub]) => (
          <button key={k} type="button" onClick={() => setD((x) => ({ ...x, side: k }))}
            className={cn('rounded-[16px] border p-3.5 text-left transition-colors', d.side === k ? 'border-gold/70 bg-gold/[0.07]' : 'border-line bg-surface')}>
            <I className={cn('size-[18px]', d.side === k ? 'text-gold' : 'text-ink-3')} />
            <p className="mt-3 text-[15px] font-semibold">{t}</p>
            <p className="mt-0.5 text-xs text-ink-3">{sub}</p>
          </button>
        ))}
      </div>

      <p className="mt-5 mb-2 text-[13px] text-ink-2">Asset</p>
      <div className="space-y-2.5" role="radiogroup">
        {ASSETS.map((a) => {
          const on = d.asset === a.k
          return (
            <button key={a.k} type="button" role="radio" aria-checked={on} onClick={() => setD((x) => ({ ...x, asset: a.k }))}
              className={cn('flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left transition-colors', on ? 'border-gold/70 bg-gold/[0.05]' : 'border-line bg-surface')}>
              <span className={cn('grid size-10 place-items-center rounded-full bg-surface-3 text-[10px] font-bold', a.tone)}>{a.k}</span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{a.name}</span><span className="block text-xs text-ink-3">{bal(a.k)} available</span></span>
              <span className={cn('grid size-5 place-items-center rounded-full border-2', on ? 'border-gold' : 'border-line-strong')}>{on && <span className="size-2.5 rounded-full bg-gold" />}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex gap-2.5 rounded-[14px] border border-gold/30 bg-gold/[0.07] p-3.5 text-xs leading-relaxed text-gold/90">
        <Lock className="size-4 shrink-0" />{d.side === 'sell' ? 'Your crypto moves into escrow when a buyer opens an order, not before.' : "The seller's crypto is reserved in escrow before you're asked to pay."}
      </div>

      <MBottomAction>
        <button type="button" className={mBtn.gold} onClick={() => { saveDraft(d); nav('/p2p/offers/new/rates') }}><ArrowRight className="size-[18px]" />Continue</button>
      </MBottomAction>
    </div>
  )
}

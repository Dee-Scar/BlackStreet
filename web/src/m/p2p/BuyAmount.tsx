import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowRight, ArrowUpDown, Delete, SearchX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, useCountdown } from '@/components/ui'
import { MBottomAction, MHeader } from '@/components/mobile'
import { offerById, sellerById } from '@/data/p2p'
import { cn, mmss, ngn } from '@/lib/utils'
import { usdtFmt } from '@/pages/p2p/shared'
import { mBtn } from './shared'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const
const group = (raw: string) => {
  const [i = '', d] = raw.split('.')
  const g = (i.replace(/^0+(?=\d)/, '') || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return d !== undefined ? `${g}.${d}` : g
}

export default function MBuyAmount() {
  const { offerId = '' } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const off = offerById(offerId)
  const wallet = useApp((s) => s.wallet)
  const selling = off?.side === 'buy'
  useTitle(selling ? 'Sell USDT' : 'Buy USDT')
  const [lockAt] = useState(() => Date.now() + 10 * 60_000)
  const left = useCountdown(lockAt)

  const initial = Number(sp.get('amt')) || (off ? Math.min(off.max, Math.max(off.min, Math.round(1000 * off.rate))) : 0)
  // raw = what the keypad edits; `usdtMode` = keypad types USDT instead of naira
  const [usdtMode, setUsdtMode] = useState(false)
  const [raw, setRaw] = useState(String(Math.round(initial)))
  const num = Number(raw) || 0
  const amt = off ? (usdtMode ? Math.round(num * off.rate * 100) / 100 : num) : 0
  const qty = off ? (usdtMode ? num : Math.round((num / off.rate) * 100) / 100) : 0

  const error = useMemo(() => {
    if (!off) return ''
    if (!amt) return 'Enter an amount'
    if (amt < off.min) return `Minimum is ${ngn(off.min, 0)}`
    if (amt > off.max) return `Maximum is ${ngn(off.max, 0)}`
    if (!selling && amt > wallet.available) return `Exceeds your balance of ${ngn(wallet.available)}`
    if (selling && qty > wallet.usdt) return `You only have ${usdtFmt(wallet.usdt)} USDT`
    if (qty > off.available) return `Only ${usdtFmt(off.available)} USDT left on this offer`
    return ''
  }, [amt, qty, off, selling, wallet])

  if (!off) return (
    <div>
      <MHeader back="/p2p" title="Offer" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">This offer is no longer available</p><p className="mt-1 text-sm text-ink-3">The seller may have paused it.</p></div>
    </div>
  )
  const s = sellerById(off.sellerId)!

  const press = (k: (typeof KEYS)[number]) => {
    if (typeof navigator !== 'undefined') navigator.vibrate?.(8)
    setRaw((r) => {
      if (k === 'del') return r.length > 1 ? r.slice(0, -1) : '0'
      if (k === '.') return r.includes('.') ? r : r + '.'
      if (r.includes('.') && r.split('.')[1]!.length >= 2) return r
      if (r.replace('.', '').length >= 11) return r
      return r === '0' ? k : r + k
    })
  }
  const setNgn = (v: number) => { const val = Math.min(v, off.max); setUsdtMode(false); setRaw(String(Math.round(val))) }
  const flip = () => {
    if (usdtMode) { setRaw(String(Math.round(amt))); setUsdtMode(false) }
    else { setRaw(String(qty)); setUsdtMode(true) }
  }
  const cap = selling ? Math.min(off.max, wallet.usdt * off.rate) : Math.min(off.max, wallet.available)
  const shown = group(raw)

  return (
    <div className="flex min-h-[calc(100dvh-24px)] flex-col">
      <MHeader back title={selling ? 'Sell USDT' : 'Buy USDT'} />

      <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
        <Avatar name={s.name} size={34} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{s.name}</p><p className="text-xs text-ink-3">Rate locked for <span className="num">{mmss(left)}</span></p></div>
        <p className="font-display text-[15px] font-bold text-gold num">{ngn(off.rate)}</p>
      </div>

      <p className="mt-6 text-center text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{selling ? (usdtMode ? 'You sell' : 'You receive') : usdtMode ? 'You receive' : 'You pay'}</p>
      <div className="mt-2 flex items-center justify-center gap-1.5 font-display font-bold">
        {!usdtMode && <span className="text-[34px] text-ink-3">₦</span>}
        <m.span key={usdtMode ? 'u' : 'n'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className={cn('leading-none tracking-[-0.02em] num', shown.length > 11 ? 'text-[34px]' : shown.length > 8 ? 'text-[40px]' : 'text-[44px]', error && num > 0 && 'text-red')}>{shown}</m.span>
        {usdtMode && <span className="ml-1 text-[20px] text-ink-3">USDT</span>}
        <span className="ml-0.5 h-10 w-[2px] animate-pulse rounded-full bg-gold" />
      </div>
      <button type="button" onClick={flip} aria-label="Switch currency" className="mx-auto mt-3 grid size-9 place-items-center rounded-full border border-line-strong bg-surface-2 text-gold transition-transform active:rotate-180">
        <ArrowUpDown className="size-4" />
      </button>
      <p className="mt-3 text-center text-[13px] text-ink-3">
        {usdtMode ? (selling ? 'You receive ' : 'You pay ') : selling ? 'You sell ' : 'You receive '}
        <span className={cn('font-mono font-semibold', usdtMode ? 'text-ink' : 'text-green')}>{usdtMode ? ngn(amt) : `${usdtFmt(qty)} USDT`}</span>
      </p>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {[[100_000, '₦100k'], [500_000, '₦500k'], [1_000_000, '₦1m'], [cap, 'Max']].map(([v, l]) => (
          <button key={l} type="button" onClick={() => setNgn(v as number)} className="h-9 rounded-full border border-line-strong bg-surface text-[13px] font-medium text-ink-2 active:border-gold active:text-gold">{l}</button>
        ))}
      </div>
      <p className={cn('mt-3 text-center text-xs', error && num > 0 ? 'text-red' : 'text-ink-3')}>{error && num > 0 ? error : `Order limits ${ngn(off.min, 0)} – ${ngn(off.max, 0)}`}</p>

      <div className="mt-auto grid grid-cols-3 gap-2.5 pt-6">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => press(k)} aria-label={k === 'del' ? 'Delete' : k}
            className="grid h-[54px] place-items-center rounded-[14px] border border-line bg-surface font-display text-[22px] font-medium transition-colors active:bg-surface-3">
            {k === 'del' ? <Delete className="size-5 text-ink-2" /> : k}
          </button>
        ))}
      </div>

      <MBottomAction>
        <button type="button" disabled={!!error} className={mBtn.gold} onClick={() => nav(`/p2p/buy/${off.id}/review?amt=${amt}&method=${encodeURIComponent(sp.get('method') ?? off.methods[0] ?? 'Bank transfer')}`)}>
          <ArrowRight className="size-[18px]" />Continue
        </button>
      </MBottomAction>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { m } from 'motion/react'
import { ArrowDownRight, ArrowUpRight, RefreshCw } from 'lucide-react'
import { useLiveUsdRate, loadUsdRate } from '@/lib/usdRate'
import { cn } from '@/lib/utils'

const ago = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 10 ? 'just now' : s < 60 ? `${s}s ago` : `${Math.round(s / 60)}m ago` }

/** "$1 = ₦1,389.33 · Live" strip under the Home balance card. */
export function RateStrip() {
  const { rate, prev, at, source, loading, error } = useLiveUsdRate()
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 10_000); return () => clearInterval(t) }, [])
  const diff = rate !== null && prev !== null ? rate - prev : 0
  const fmt = (n: number) => n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <m.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
      className="mt-2.5 flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-2.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-green/12 font-display text-[13px] font-bold text-green">$</span>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-1.5 font-display text-[15px] font-bold num">
          {rate === null ? <span className="text-ink-3">{error ? 'Rate unavailable' : 'Loading rate…'}</span> : <>$1 = ₦{fmt(rate)}</>}
          {diff !== 0 && (
            <span className={cn('inline-flex items-center text-[11px] font-semibold', diff > 0 ? 'text-green' : 'text-red')}>
              {diff > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{fmt(Math.abs(diff))}
            </span>
          )}
        </p>
        <p className="flex items-center gap-1.5 text-[11px] text-ink-3">
          {source === 'live' && <span className="relative flex size-1.5"><span className="absolute inset-0 animate-ping rounded-full bg-green" /><span className="relative size-1.5 rounded-full bg-green" /></span>}
          {source === 'daily' ? 'Official rate · updates daily' : source === 'live' ? 'Live dollar rate' : 'Dollar to naira'}
          {at > 0 && <> · {ago(Date.now() - at)}</>}
        </p>
      </div>
      <button type="button" aria-label="Refresh rate" onClick={() => void loadUsdRate()} className="grid size-8 place-items-center rounded-full text-ink-3 active:scale-95">
        <RefreshCw className={cn('size-4', loading && 'animate-spin')} />
      </button>
    </m.div>
  )
}

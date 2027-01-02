import { useEffect, useState } from 'react'
import { m } from 'motion/react'
import { ArrowDownRight, ArrowUpRight, RefreshCw } from 'lucide-react'
import { useLiveUsdRate, loadUsdRate } from '@/lib/usdRate'
import { cn } from '@/lib/utils'

const ago = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return s < 10 ? 'just now' : s < 60 ? `${s}s ago` : `${Math.round(s / 60)}m ago` }

/** "$1 = ₦1,389.33 · Live" strip under the Home balance card (mobile) or the stat cards (desktop). */
export function RateStrip({ desktop = false }: { desktop?: boolean }) {
  const { rate, prev, at, source, loading, error } = useLiveUsdRate()
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 10_000); return () => clearInterval(t) }, [])
  const diff = rate !== null && prev !== null ? rate - prev : 0
  const fmt = (n: number) => n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <m.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
      className={desktop ? 'card flex items-center gap-4 px-5 py-4' : 'mt-3.5 flex items-center gap-3.5 rounded-[20px] border border-line bg-surface px-4 py-3.5 shadow-[0_8px_18px_-14px_#00000059]'}>
      <span className={cn('grid shrink-0 place-items-center rounded-full bg-green/12 font-display font-bold text-green', desktop ? 'size-11 text-[17px]' : 'size-11 text-[18px]')}>$</span>
      <div className="min-w-0 flex-1">
        <p className={cn('flex items-baseline gap-1.5 font-display font-bold num', desktop ? 'text-[22px]' : 'text-[18px]')}>
          {rate === null ? <span className="text-ink-3">{error ? 'Rate unavailable' : 'Loading rate…'}</span> : <>$1 = ₦{fmt(rate)}</>}
          {diff !== 0 && (
            <span className={cn('inline-flex items-center text-[11px] font-semibold', diff > 0 ? 'text-green' : 'text-red')}>
              {diff > 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{fmt(Math.abs(diff))}
            </span>
          )}
        </p>
        <p className={cn('flex items-center gap-1.5 text-ink-3', desktop ? 'mt-0.5 text-[13px]' : 'mt-0.5 text-[13px] text-ink-2')}>
          {source === 'live' && <span className={cn('relative flex', desktop ? 'size-1.5' : 'size-2')}><span className="absolute inset-0 animate-ping rounded-full bg-green" /><span className="relative size-full rounded-full bg-green" /></span>}
          {source === 'daily' ? 'Official rate · updates daily' : source === 'live' ? 'Live dollar rate' : 'Dollar to naira'}
          {at > 0 && <> · {ago(Date.now() - at)}</>}
        </p>
      </div>
      <button type="button" aria-label="Refresh rate" onClick={() => void loadUsdRate()} className={cn('grid place-items-center rounded-full text-ink-3 active:scale-95', desktop ? 'size-10 border border-line hover:border-line-strong hover:text-ink' : 'size-10 text-ink-2')}>
        <RefreshCw className={cn(desktop ? 'size-4' : 'size-[22px]', loading && 'animate-spin')} />
      </button>
    </m.div>
  )
}

import { m } from 'motion/react'
import { cn } from '@/lib/utils'

const TONE: Record<string, string> = { BTC: 'text-[#F7931A]', ETH: 'text-[#8EA2F5]', USDT: 'text-[#26A17B]', SOL: 'text-[#B98CFF]', USDC: 'text-[#5A9BE6]', BNB: 'text-[#F3BA2F]' }

/** Round ticker badge ("BTC" in brand colour). */
export const CoinBadge = ({ sym, size = 40 }: { sym: string; size?: number }) => (
  <span className={cn('grid shrink-0 place-items-center rounded-full bg-surface-3 font-bold', TONE[sym] ?? 'text-gold')} style={{ width: size, height: size, fontSize: sym.length > 3 ? size * 0.24 : size * 0.27 }}>{sym}</span>
)

/** Stretch a short history into `n` points with gentle noise so bar charts look alive. */
export function bars(history: number[], n: number, wobble = 0.012, seed = 1) {
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * (history.length - 1)
    const lo = Math.floor(x), hi = Math.min(history.length - 1, lo + 1)
    const v = history[lo]! + (history[hi]! - history[lo]!) * (x - lo)
    out.push(v * (1 + Math.sin(i * 1.7 + seed) * wobble))
  }
  return out
}

/** Column chart (M33 design): muted green bars, last bar highlighted. */
export function BarChart({ data, height = 150, up = true, className }: { data: number[]; height?: number; up?: boolean; className?: string }) {
  const min = Math.min(...data), max = Math.max(...data)
  const span = max - min || 1
  return (
    <div className={cn('flex items-end gap-[5px]', className)} style={{ height }}>
      {data.map((v, i) => {
        const last = i === data.length - 1
        return (
          <m.span key={i} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.025, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={cn('flex-1 origin-bottom rounded-t-[3px]', last ? (up ? 'bg-gold' : 'bg-red') : up ? 'bg-green/20' : 'bg-red/20')}
            style={{ height: `${28 + ((v - min) / span) * 72}%` }} />
        )
      })}
    </div>
  )
}

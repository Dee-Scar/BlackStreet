import { Clock } from 'lucide-react'

/** Shown in place of a feature that needs Cloud Functions or Storage while the backend is on the free plan. */
export function SparkNote({ title, text, onClose }: { title: string; text: string; onClose?: () => void }) {
  return (
    <div className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><Clock className="size-5" /></span>
      <p className="mt-3 text-[11px] font-bold tracking-[0.16em] text-gold">COMING SOON</p>
      <h3 className="mt-1 font-display text-lg font-bold">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-[340px] text-[13.5px] leading-relaxed text-ink-2">{text}</p>
      {onClose && (
        <button type="button" onClick={onClose} className="mt-6 flex h-12 w-full items-center justify-center rounded-[14px] border border-line-strong font-semibold text-ink active:bg-surface-2">Got it</button>
      )}
    </div>
  )
}

export const SPARK_PAY = 'This switches on when payments launch. Your account, communities and messages already work.'

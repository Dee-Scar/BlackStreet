import type { ReactNode } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import { Stepper } from '@/components/ui'
import { SplitHeadline } from '@/components/fx'

export const KYC_STEPS = ['Details', 'Document', 'Selfie', 'Review']

export function VHeader({ title, sub, step }: { title: string; sub: string; step?: number }) {
  return (
    <div className="mb-6">
      <SplitHeadline text={title} className="font-display text-[28px] font-bold tracking-[-0.01em]" />
      <p className="mt-1 mb-6 text-[15px] text-ink-2">{sub}</p>
      {step !== undefined && <Stepper steps={KYC_STEPS} current={step} />}
    </div>
  )
}

export function Tips({ good, bad }: { good: string[]; bad: string[] }) {
  return (
    <ul className="space-y-3 text-sm text-ink-2">
      {good.map((t) => <li key={t} className="flex items-center gap-2.5"><CheckCircle2 className="size-4 text-green" />{t}</li>)}
      {bad.map((t) => <li key={t} className="flex items-center gap-2.5"><XCircle className="size-4 text-red" />{t}</li>)}
    </ul>
  )
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="rounded-[12px] border border-line bg-surface-2 px-4 py-3">
      <p className="text-xs text-ink-3">{label}</p>
      <p className={`mt-1 font-display text-[17px] font-bold ${tone ?? ''}`}>{value}</p>
    </div>
  )
}

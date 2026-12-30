import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { ShieldCheck, ArrowLeft, Bell } from 'lucide-react'
import { toast } from 'sonner'
import { LIVE, SPARK } from '@/lib/env'

/**
 * With the live backend on, money features that need a licensed escrow /
 * custody partner (P2P, FX desks, crypto, gift cards, agent funding) are not
 * allowed to run on simulated balances. Their transactional screens show this
 * instead; browsing the marketplaces still works.
 */
export function Soon({ feature, children, server, note }: { feature: string; children: ReactNode; server?: boolean; note?: string }) {
  const nav = useNavigate()
  // server = only gated while the backend has no Cloud Functions (free plan)
  if (!LIVE || (server && !SPARK)) return <>{children}</>
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[440px] flex-col items-center justify-center px-6 text-center">
      <m.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}
        className="relative grid size-20 place-items-center rounded-[24px] bg-gradient-to-br from-gold to-gold-deep shadow-[0_16px_40px_-14px_rgb(213_173_98/0.7)]">
        <ShieldCheck className="size-9 text-on-gold" strokeWidth={1.7} />
      </m.div>
      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gold">COMING SOON</p>
      <h1 className="mt-2 font-display text-[24px] font-extrabold tracking-[-0.02em]">{feature} is almost here</h1>
      <p className="mt-2.5 text-[14.5px] leading-relaxed text-ink-3">
        {note ?? (server
          ? 'We’re connecting our payment partners so every naira moves safely. Your account, communities and messages already work.'
          : 'We’re finishing onboarding with a licensed escrow partner so every naira and coin is held safely. You’ll be able to trade here as soon as it’s live.')}
      </p>
      <div className="mt-7 flex w-full flex-col gap-2.5">
        <button type="button" onClick={() => { toast.success("You're on the list", { description: `We'll notify you when ${feature} opens.` }) }}
          className="flex h-12 items-center justify-center gap-2 rounded-[14px] bg-gold font-semibold text-on-gold active:scale-[0.98]"><Bell className="size-[18px]" />Notify me</button>
        <button type="button" onClick={() => nav(-1)} className="flex h-12 items-center justify-center gap-2 rounded-[14px] border border-line-strong font-semibold text-ink active:bg-surface-2"><ArrowLeft className="size-[18px]" />Go back</button>
      </div>
    </div>
  )
}

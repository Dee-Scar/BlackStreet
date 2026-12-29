import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { m } from 'motion/react'
import { ShieldCheck, CheckCircle2, Scale, ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand'
import { NumberTicker, SplitHeadline } from '@/components/fx'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { LIVE } from '@/lib/env'
import { liveGoogle } from '@/lib/authLive'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-[560px_minmax(0,1fr)]">
      <aside className="relative flex flex-col overflow-hidden border-r border-line bg-[image:var(--auth-aside)] px-14 py-14 grain">
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-40 size-[520px] animate-float rounded-full bg-[radial-gradient(closest-side,#d5ad6222,transparent)] blur-xl" />
        <Logo />
        <div className="relative my-auto">
          <SplitHeadline text={'Move money across\nborders without losing\nit to strangers.'} className="font-display text-[40px] leading-[1.1] font-extrabold tracking-[-0.03em]" />
          <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-7 max-w-[420px] text-[15px] leading-relaxed text-ink-2">
            Every P2P trade is held in escrow until both sides confirm. Verified agents, real rates, no cold-calling a stranger’s account.
          </m.p>
          <ul className="mt-8 space-y-4">
            {[[ShieldCheck, 'Funds locked in escrow, released only on confirmation'], [CheckCircle2, 'Agents and sellers verified before they can trade'], [Scale, 'Independent dispute review with a written ruling']].map(([I, t], i) => {
              const Ic = I as typeof ShieldCheck
              return (
                <m.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.08 }} className="flex items-center gap-3 text-sm text-ink-2">
                  <span className="grid size-8 place-items-center rounded-[8px] bg-gold-soft text-gold"><Ic className="size-4" /></span>{t as string}
                </m.li>
              )
            })}
          </ul>
        </div>
        <div className="relative flex gap-9">
          <div><p className="font-display text-xl font-bold text-gold">₦<NumberTicker value={48} />B+</p><p className="text-xs text-ink-3">settled in escrow</p></div>
          <div><p className="font-display text-xl font-bold text-gold"><NumberTicker value={127000} /></p><p className="text-xs text-ink-3">verified traders</p></div>
          <div><p className="font-display text-xl font-bold text-gold"><NumberTicker value={0.4} format={(n) => n.toFixed(1)} />%</p><p className="text-xs text-ink-3">dispute rate</p></div>
        </div>
      </aside>
      <main className="grid place-items-center bg-[radial-gradient(80%_60%_at_70%_0%,var(--color-gold-soft),transparent)] px-10 py-12">
        <m.div className="w-full max-w-[420px]" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
          {children}
        </m.div>
      </main>
    </div>
  )
}

export function AuthTitle({ title, sub, back }: { title: string; sub: ReactNode; back?: { to: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && <Link to={back.to} className="group mb-6 inline-flex items-center gap-2 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />{back.label}</Link>}
      <h1 className="font-display text-[28px] font-bold tracking-[-0.01em]">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">{sub}</p>
    </div>
  )
}

export function SocialButtons() {
  const nav = useNavigate()
  const google = async () => {
    if (!LIVE) return toast('Google sign-in', { description: 'Available once the live backend is connected.' })
    const e = await liveGoogle(nav)
    if (e) toast.error(e)
  }
  const apple = () => toast('Sign in with Apple is coming soon')
  return (
    <>
      <div className="my-6 flex items-center gap-4 text-xs text-ink-3"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={google} className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface-2 text-sm font-medium transition-colors hover:border-line-strong hover:bg-surface-3">
          <svg viewBox="0 0 24 24" className="size-4"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.95S8.78 6.28 12 6.28c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.72 14.53 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51Z" /></svg>
          Google
        </button>
        <button type="button" onClick={apple} className="flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line bg-surface-2 text-sm font-medium transition-colors hover:border-line-strong hover:bg-surface-3">
          <svg viewBox="0 0 24 24" className="size-4"><path fill="currentColor" d="M16.36 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.86-.76-1.47.02-2.83.86-3.59 2.17-1.53 2.66-.39 6.6 1.1 8.75.73 1.05 1.6 2.24 2.74 2.2 1.1-.04 1.52-.71 2.85-.71 1.33 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.32-3.51ZM14.2 6.13c.6-.74 1.01-1.75.9-2.77-.87.04-1.93.58-2.55 1.31-.56.64-1.05 1.68-.92 2.67.97.08 1.97-.49 2.57-1.21Z" /></svg>
          Apple
        </button>
      </div>
    </>
  )
}

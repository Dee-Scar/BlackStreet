import { NavLink, Link } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import { m } from 'motion/react'
import { Logo } from '@/components/brand'
import { Button, Avatar } from '@/components/ui'
import { Shine } from '@/components/fx'
import { useApp } from '@/store/app'
import { cn } from '@/lib/utils'

const links = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/how-it-works#p2p', label: 'P2P escrow' },
  { to: '/how-it-works#agents', label: 'Payment agents' },
  { to: '/onboarding/focus', label: 'Communities' },
  { to: '/how-it-works#glance', label: 'Pricing' },
]

export function PublicNav({ active = 'How it works' }: { active?: string }) {
  const authed = useApp((s) => s.authed)
  return (
    <m.header initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="sticky top-0 z-40 border-b border-line bg-bg/75 backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1328px] items-center gap-10 px-6">
        <Logo />
        <nav className="flex items-center gap-7">
          {links.map((l) => (
            <NavLink key={l.label} to={l.to} className={cn('relative text-[15px] transition-colors hover:text-ink', l.label === active ? 'font-medium text-ink' : 'text-ink-2')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {authed ? (
            <Button to="/home" className="group">Open dashboard<Shine /></Button>
          ) : (
            <>
              <Link to="/login" className="px-2 text-[15px] text-ink-2 transition-colors hover:text-ink">Log in</Link>
              <Button to="/signup" className="group">Create account<Shine /></Button>
            </>
          )}
        </div>
      </div>
    </m.header>
  )
}

export function OnboardingNav({ step, label, progress }: { step: number; label: string; progress: number }) {
  const user = useApp((s) => s.user)
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-[1328px] items-center px-6">
        <Logo />
        <div className="mx-auto flex items-center gap-4 text-sm text-ink-2">
          <span>Step {step} of 2 · {label}</span>
          <span className="relative h-1 w-[220px] overflow-hidden rounded-full bg-surface-3">
            <m.span className="absolute inset-y-0 left-0 rounded-full bg-gold" initial={{ width: `${progress - 50}%` }} animate={{ width: `${progress}%` }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} />
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/home" className="text-sm text-ink-3 hover:text-ink">Skip for now</Link>
          <span className="flex h-[38px] items-center gap-2.5 rounded-full border border-line pr-3.5 pl-1">
            <Avatar name={user.name} size={30} />
            <span className="text-sm font-medium">{user.first}</span>
          </span>
        </div>
      </div>
    </header>
  )
}

export function PrototypeFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-[1328px] items-center gap-4 px-6 py-4">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1 text-xs text-ink-2"><FlaskConical className="size-3.5" /> Prototype · simulated balances</span>
        <p className="text-xs text-ink-3">BlackStreet introduces and verifies payment agents; it does not hold funds or settle on their behalf. P2P escrow is operated with an appropriately authorised financial partner.</p>
      </div>
    </footer>
  )
}

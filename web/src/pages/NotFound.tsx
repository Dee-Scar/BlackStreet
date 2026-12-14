import { Compass } from 'lucide-react'
import { Logo } from '@/components/brand'
import { Button } from '@/components/ui'
import { GridBackdrop, SplitHeadline } from '@/components/fx'

export default function NotFound() {
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-6 text-center">
      <GridBackdrop />
      <div className="absolute top-8 left-14"><Logo /></div>
      <div className="relative">
        <p className="font-mono text-sm text-gold">404 · BS-NOT-FOUND</p>
        <SplitHeadline text="This street doesn’t exist." className="mt-4 font-display text-6xl font-extrabold tracking-[-0.03em]" />
        <p className="mx-auto mt-4 max-w-md text-ink-2">The page you’re looking for moved or never existed. Your balances are exactly where you left them.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button to="/home" icon={Compass}>Back to dashboard</Button>
          <Button to="/" variant="outline">Visit homepage</Button>
        </div>
      </div>
    </div>
  )
}

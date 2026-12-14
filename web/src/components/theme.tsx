import { useEffect, useState } from 'react'
import { AnimatePresence, m } from 'motion/react'
import { Moon, Sun } from 'lucide-react'
import { useApp } from '@/store/app'
import { cn } from '@/lib/utils'

const LIGHT_MQ = '(prefers-color-scheme: light)'

/** True when the light theme is showing (chosen, or "system" on a light-mode device). */
export function useIsLight() {
  const theme = useApp((s) => s.theme)
  const [sysLight, setSysLight] = useState(() => matchMedia(LIGHT_MQ).matches)
  useEffect(() => {
    const mq = matchMedia(LIGHT_MQ)
    const on = () => setSysLight(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return theme === 'light' || (theme === 'system' && sysLight)
}

/** Sun / moon button that flips between light and dark. */
export function ThemeToggle({ className }: { className?: string }) {
  const light = useIsLight()
  const setAppearance = useApp((s) => s.setAppearance)
  const Icon = light ? Moon : Sun
  return (
    <button type="button" onClick={() => setAppearance({ theme: light ? 'dark' : 'light' })}
      aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'} title={light ? 'Dark mode' : 'Light mode'}
      className={cn('relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-line-strong bg-surface/80 text-ink transition-transform active:scale-95', className)}>
      <AnimatePresence mode="wait" initial={false}>
        <m.span key={light ? 'moon' : 'sun'} initial={{ rotate: -90, scale: 0.5, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0.5, opacity: 0 }} transition={{ duration: 0.25 }}>
          <Icon className="size-[18px]" strokeWidth={1.9} />
        </m.span>
      </AnimatePresence>
    </button>
  )
}

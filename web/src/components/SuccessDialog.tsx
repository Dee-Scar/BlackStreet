import type { ReactNode } from 'react'
import { m } from 'motion/react'
import { Modal } from './ui'

export function AnimatedCheck({ size = 72, color = '#24c78a' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden>
      <m.circle cx="36" cy="36" r="33" fill={`${color}1f`} stroke={color} strokeWidth="2.5" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }} />
      <m.path d="M22 37.5l9.5 9.5L51 27" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.45, ease: 'easeOut' }} />
    </svg>
  )
}

export function SuccessDialog({ open, onClose, title, children, actions }: { open: boolean; onClose: () => void; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} width={460}>
      <div className="flex flex-col items-center text-center">
        <AnimatedCheck />
        <m.h2 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="mt-5 font-display text-2xl font-bold">{title}</m.h2>
        <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }} className="mt-2 w-full text-sm text-ink-2">{children}</m.div>
        {actions && <m.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }} className="mt-6 grid w-full grid-cols-2 gap-3">{actions}</m.div>}
      </div>
    </Modal>
  )
}

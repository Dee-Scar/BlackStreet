import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export const B_PATH =
  'M0 0l66 0c25 0 41 12 41 32 0 11-4 19-13 25l-64 16 0 11 67-19c10 6 15 14 15 25 0 21-16 34-42 34l-70 0 0-124z m30 24l0 25 33-8c9-2 14-5 14-10 0-5-4-7-13-7l-34 0z m0 76l37 0c10 0 16-3 16-9 0-5-4-8-11-8l-42 12 0 5z'

export function BMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <span className={cn('grid shrink-0 place-items-center rounded-[9px] bg-gold shadow-[inset_0_1px_0_#ffffff40,0_6px_20px_-6px_#d5ad6280]', className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 112 124" style={{ width: size * 0.52, height: size * 0.56 }} aria-hidden>
        <path d={B_PATH} fill="#090909" fillRule="evenodd" />
      </svg>
    </span>
  )
}

export function Logo({ to = '/', size = 34, className, text = true }: { to?: string; size?: number; className?: string; text?: boolean }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-3', className)} aria-label="BlackStreet home">
      <span className="transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-105"><BMark size={size} /></span>
      {text && <span className="font-display text-[15px] font-extrabold tracking-[0.12em] text-ink">BLACKSTREET</span>}
    </Link>
  )
}

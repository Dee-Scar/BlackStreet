import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

const fmt2 = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmt0 = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 })

/** ₦1,234.00 — set dp=0 for whole naira */
export const ngn = (n: number, dp: 0 | 2 = 2) => `${n < 0 ? '−' : ''}₦${(dp ? fmt2 : fmt0).format(Math.abs(n))}`
export const signedNgn = (n: number, dp: 0 | 2 = 2) => (n > 0 ? '+' : '') + ngn(n, dp)
export const usdt = (n: number) => `${fmt2.format(n)} USDT`
export const num = (n: number, dp = 0) => new Intl.NumberFormat('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n)
export const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('')

export const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min
export const makeRef = (kind: string) => `BS-${kind}-${rand(10000, 99999)}`

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export const parseAmount = (s: string) => {
  const n = Number(String(s).replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

export const formatInputAmount = (s: string) => {
  const clean = s.replace(/[^0-9.]/g, '')
  const [w = '', d] = clean.split('.')
  const whole = w ? fmt0.format(Number(w)) : ''
  return d !== undefined ? `${whole || '0'}.${d.slice(0, 2)}` : whole
}

const dtf = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const tf = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
export const fmtDate = (t: number) => dtf.format(t)
export const fmtTime = (t: number) => tf.format(t)
export const fmtTimeSec = (t: number) =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(t)

export const ago = (t: number) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h`
  return `${Math.round(h / 24)}d`
}

export const mmss = (secs: number) => {
  const s = Math.max(0, Math.floor(secs))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export const downloadText = (filename: string, text: string, type = 'text/plain') => {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowDown, Lock, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, Verified } from '@/components/ui'
import { MBottomAction, MHeader } from '@/components/mobile'
import { MDetails, SlideToConfirm } from '@/m/p2p/shared'
import { deskRate, fxMerchantById } from '@/data/markets'
import { fxFmt, useFxTrades } from '@/store/fxTrades'
import { mmss, sleep } from '@/lib/utils'

export const LOCK_MS = 10 * 60_000
export const rateLabel = (from: string, to: string, r: number) => (r >= 1 ? `${fxFmt(to, r, 2)} / ${fxFmt(from, 1)}` : `${fxFmt(from, 1 / r, 2)} / ${fxFmt(to, 1)}`)

/** Reads ?from&to&amt for a desk and keeps a 10-minute firm-rate lock ticking. */
export function useFxQuote() {
  const { desk = '' } = useParams()
  const [sp] = useSearchParams()
  const m = fxMerchantById(desk)
  const from = sp.get('from') ?? 'USD'
  const to = sp.get('to') ?? 'NGN'
  const amount = Number(sp.get('amt')) || 5000
  const [until, setUntil] = useState(() => Date.now() + LOCK_MS)
  const [left, setLeft] = useState(LOCK_MS / 1000)
  useEffect(() => {
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((until - Date.now()) / 1000))
      setLeft(l)
      if (!l) { setUntil(Date.now() + LOCK_MS); toast('Rate refreshed', { description: 'The 10-minute lock expired, so the merchant sent a new firm rate.' }) }
    }, 500)
    return () => clearInterval(t)
  }, [until])
  const rate = m ? deskRate(m, from, to) : 0
  return { m, from, to, amount, rate, recv: amount * rate, left }
}

/** M43.1 — FX · Review & lock rate */
export default function MFxReview() {
  const nav = useNavigate()
  const open = useFxTrades((s) => s.open)
  const { m, from, to, amount, rate, recv, left } = useFxQuote()
  useTitle('Review exchange')
  if (!m || from === to || m.status === 'offline') return <Navigate to="/fx" replace />

  const confirm = async () => {
    await sleep(900)
    const t = open({ desk: m.id, from, to, amount, rate })
    toast.success(`${fxFmt(to, t.recv)} reserved in escrow`, { description: `${m.name}'s funds are locked for ${t.id}.` })
    nav(`/fx/orders/${t.id}`, { replace: true })
  }

  return (
    <div>
      <MHeader back title="Review exchange" />
      <div className="flex items-center gap-3 rounded-[16px] border border-line bg-surface px-3.5 py-3">
        <Avatar name={m.name} size={38} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[15px] font-semibold"><span className="truncate">{m.name}</span>{m.verified && <Verified compact />}</p>
          <p className="truncate text-xs text-ink-3">{m.trades.toLocaleString()} trades · {m.completion}% · ~{m.eta} min release</p>
        </div>
        <span className="shrink-0 font-display text-[15px] font-bold text-gold num">{rate >= 1 ? fxFmt(to, rate, 2) : rate.toFixed(5)}</span>
      </div>

      <div className="mt-3 rounded-[18px] border border-line bg-surface px-4 py-5 text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">YOU SEND</p>
        <p className="mt-1 font-display text-[32px] font-bold leading-tight num">{fxFmt(from, amount, 2)}</p>
        <span className="mx-auto my-3 grid size-8 place-items-center rounded-full bg-surface-3 text-gold"><ArrowDown className="size-4" /></span>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">YOU RECEIVE</p>
        <p className="mt-1 font-display text-[32px] font-bold leading-tight text-green num">{fxFmt(to, recv, recv >= 1000 ? 0 : 2)}</p>
      </div>

      <div className="mt-3 flex items-center gap-2.5 rounded-[14px] border border-gold/25 bg-gold/[0.08] px-4 py-3 text-[13px] font-semibold text-gold">
        <Lock className="size-4 shrink-0" /><span className="min-w-0 flex-1 truncate">Rate locked at {rateLabel(from, to, rate)}</span><span className="font-mono">{mmss(left)}</span>
      </div>

      <MDetails className="mt-3" rows={[
        ['Corridor', `${from} → ${to}`],
        ['Merchant fee', '₦0.00', 'text-green'],
        ['BlackStreet fee', '₦0.00', 'text-green'],
        ['Settlement window', '30 minutes'],
      ]} />

      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-gold/25 bg-gold/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-gold">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <p>Escrow protected. The merchant's {fxFmt(to, Math.round(recv))} is reserved by our authorised financial partner before you send {from === 'USD' ? 'a dollar' : `any ${from}`}.</p>
      </div>

      <MBottomAction>
        <SlideToConfirm label="Slide to open escrow" onConfirm={confirm} />
      </MBottomAction>
    </div>
  )
}

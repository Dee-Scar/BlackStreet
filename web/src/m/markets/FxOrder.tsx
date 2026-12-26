import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { Check, ChevronRight, Circle, CircleCheck, Clock, Copy, Eye, FileCheck2, FileText, Hourglass, Loader, Lock, MessageCircle, ShieldAlert, Star, TriangleAlert, Upload, Wallet, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar } from '@/components/ui'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'
import { FX_PAY_MS, FX_RELEASE_MS, fxMerchantById, type FxMerchant, type FxTrade } from '@/data/markets'
import { fxFmt, useFxTrades } from '@/store/fxTrades'
import { cn, copy, downloadText, fmtDate, fmtTime, mmss } from '@/lib/utils'
import { rateLabel } from './FxReview'

export const RELEASE_WINDOW_MS = 15 * 60_000
const STEPS = ['Rate', 'Escrow', 'You pay', 'Release']

/** Where the buyer sends their currency. Naira legs go to the merchant's Nigerian account. */
export const payee = (mc: FxMerchant, from: string) =>
  from === 'NGN' ? { name: 'GTBank, Nigeria', number: '0211 458 337', holder: mc.name, swift: 'GTBINGLA' } : mc.bank

export function FxSteps({ current }: { current: number }) {
  return (
    <ol className="my-4 grid grid-cols-4">
      {STEPS.map((s, i) => {
        const done = i < current, active = i === current
        return (
          <li key={s} className="flex flex-col items-center gap-1.5">
            <span className={cn('grid size-7 place-items-center rounded-full border', done ? 'border-green/40 bg-green/15 text-green' : active ? 'border-gold/70 bg-gold/15 text-gold' : 'border-line-strong bg-surface-3 text-ink-3')}>
              {done ? <Check className="size-3.5" strokeWidth={2.5} /> : active ? <Loader className="size-3.5 animate-[spin_3s_linear_infinite]" /> : <Circle className="size-3" />}
            </span>
            <span className={cn('text-[11px]', active ? 'font-semibold text-gold' : done ? 'text-ink-2' : 'text-ink-3')}>{s}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Ticks every second and drives the simulated merchant release / payment expiry. */
export function useFxClock(t: FxTrade | undefined) {
  const release = useFxTrades((s) => s.release)
  const cancel = useFxTrades((s) => s.cancel)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!t || (t.status !== 'reserved' && t.status !== 'sent')) return
    const tick = setInterval(() => setNow(Date.now()), 1000)
    const due = t.status === 'sent' ? (t.sentAt ?? 0) + FX_RELEASE_MS - Date.now() : t.createdAt + FX_PAY_MS - Date.now()
    const fire = setTimeout(() => (t.status === 'sent' ? release(t.id) : cancel(t.id)), Math.max(0, due))
    return () => { clearInterval(tick); clearTimeout(fire) }
  }, [t, release, cancel])
  return now
}

export const fxReceipt = (t: FxTrade, mc: FxMerchant) => downloadText(`${t.id}.txt`, [
  'BLACKSTREET — FX EXCHANGE RECEIPT (SIMULATED)', '',
  `Order: ${t.id}`, `Merchant: ${mc.name}`, `You sent: ${fxFmt(t.from, t.amount, 2)}`, `You received: ${fxFmt(t.to, t.recv, 2)}`,
  `Rate: ${rateLabel(t.from, t.to, t.rate)}`, `Released: ${fmtDate(t.releasedAt ?? Date.now())} ${fmtTime(t.releasedAt ?? Date.now())}`,
].join('\n'))

/** M43.2 Escrow reserved & pay → M43.3 Awaiting release → M43.4 Complete */
export default function MFxOrder() {
  const { id } = useParams()
  const nav = useNavigate()
  const t = useFxTrades((s) => s.trades.find((x) => x.id === id))
  const markSent = useFxTrades((s) => s.markSent)
  const dispute = useFxTrades((s) => s.dispute)
  const rate = useFxTrades((s) => s.rate)
  const now = useFxClock(t)
  const [proofSheet, setProofSheet] = useState(false)
  const [file, setFile] = useState<{ name: string; kb: number } | null>(null)
  const [sureDispute, setSureDispute] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const short = t ? `Order ${t.id.split('-').slice(0, 3).join('-')}` : 'FX order'
  useTitle(short)
  const mc = t && fxMerchantById(t.desk)
  if (!t || !mc) return <Navigate to="/fx" replace />
  const send = fxFmt(t.from, t.amount, 2)
  const got = fxFmt(t.to, t.recv, t.recv >= 1000 ? 0 : 2)
  const chat = () => nav(`/messages?t=${mc.id}`)

  if (t.status === 'released') {
    const mins = Math.max(1, Math.round(((t.releasedAt ?? now) - t.createdAt) / 60_000))
    return (
      <div>
        <div className="flex justify-end pt-[max(14px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav('/fx')} /></div>
        <div className="mt-2"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
        <h2 className="mt-5 text-center font-display text-[24px] font-bold num">{got} released</h2>
        <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm text-ink-2">Escrow completed in {mins} minute{mins === 1 ? '' : 's'}. {t.to === 'NGN' ? 'The naira is in your wallet.' : `${mc.name} paid it to your account.`}</p>
        <FxSteps current={4} />
        <MDetails rows={[
          ['You sent', send],
          ['You received', fxFmt(t.to, t.recv, 2), 'text-green'],
          ['Rate', rateLabel(t.from, t.to, t.rate), 'font-mono'],
          ['Merchant', mc.name],
          ['Order ID', t.id, 'font-mono'],
        ]} />
        <div className="mt-3 rounded-[16px] border border-line bg-surface px-4 py-4 text-center">
          <p className="text-[14px] font-semibold">{t.rating ? 'Thanks for rating' : `Rate ${mc.name}`}</p>
          <div className="mt-2.5 flex justify-center gap-2.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <m.button key={n} type="button" whileTap={{ scale: 0.8 }} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => { rate(t.id, n); toast.success('Rating saved', { description: `You gave ${mc.name} ${n} star${n > 1 ? 's' : ''}.` }) }}>
                <Star className={cn('size-7 text-gold', (t.rating ?? 0) >= n && 'fill-gold')} />
              </m.button>
            ))}
          </div>
        </div>
        <MBottomAction>
          <button type="button" onClick={() => fxReceipt(t, mc)} className={mBtn.ghost + ' bg-transparent'}><FileText className="size-[18px]" />Receipt</button>
          <button type="button" onClick={() => nav(t.to === 'NGN' ? '/wallet' : '/fx')} className={mBtn.gold}><Wallet className="size-[18px]" />{t.to === 'NGN' ? 'Go to wallet' : 'Done'}</button>
        </MBottomAction>
      </div>
    )
  }

  if (t.status === 'disputed' || t.status === 'cancelled') {
    const d = t.status === 'disputed'
    return (
      <div>
        <MHeader back="/fx" title={short} />
        <div className="mt-4"><MStatusGlyph tone={d ? 'red' : 'gold'}>{d ? <ShieldAlert className="size-9" /> : <Clock className="size-9" />}</MStatusGlyph></div>
        <h2 className="mt-5 text-center font-display text-[24px] font-bold">{d ? 'Dispute under review' : 'Order expired'}</h2>
        <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm text-ink-2">{d ? `A moderator is checking your proof against ${mc.name}'s account. ${got} stays locked in escrow until a decision.` : `The 30-minute payment window closed, so escrow returned ${got} to ${mc.name}. Nothing was taken from you.`}</p>
        <MDetails className="mt-5" rows={[['You send', send], ['You receive', got], ['Merchant', mc.name], ['Order ID', t.id, 'font-mono']]} />
        <MBottomAction>
          {d ? <button type="button" onClick={() => nav('/messages?t=support')} className={mBtn.gold}><MessageCircle className="size-[18px]" />Message moderator</button>
            : <button type="button" onClick={() => nav('/fx')} className={mBtn.gold}>Back to FX</button>}
        </MBottomAction>
      </div>
    )
  }

  if (t.status === 'sent') {
    const left = Math.max(0, Math.round(((t.sentAt ?? now) + RELEASE_WINDOW_MS - now) / 1000))
    const pct = Math.min(1, (now - (t.sentAt ?? now)) / FX_RELEASE_MS)
    return (
      <div>
        <MHeader back="/fx" title={short} right={<MIconBtn icon={MessageCircle} label="Message merchant" className="border-0 bg-transparent" onClick={chat} />} />
        <MStatusGlyph tone="blue"><m.span animate={{ rotate: [0, 180] }} transition={{ repeat: Infinity, duration: 2.4, repeatDelay: 0.6 }}><Hourglass className="size-9" /></m.span></MStatusGlyph>
        <h2 className="mt-4 text-center font-display text-[22px] font-bold">{t.from} sent — awaiting release</h2>
        <p className="mx-auto mt-1.5 max-w-[330px] text-center text-sm text-ink-2">{mc.name} is confirming your transfer. Escrow still holds the {t.to === 'NGN' ? 'naira' : t.to}.</p>
        <FxSteps current={3} />
        <div className="rounded-[14px] border border-line bg-surface px-3.5 py-3">
          <div className="flex items-center justify-between text-[13px]"><span className="text-ink-2">Merchant release window</span><span className="font-mono font-semibold text-blue">{mmss(left)}</span></div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-3"><m.div className="h-full rounded-full bg-blue" animate={{ width: `${Math.max(8, pct * 100)}%` }} transition={{ ease: 'linear', duration: 1 }} /></div>
        </div>
        <button type="button" onClick={() => toast(t.proof ?? 'Proof of transfer', { description: 'Preview opens in the full app. Simulated here.' })} className="mt-3 flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-left">
          <span className="grid size-10 place-items-center rounded-[10px] bg-green/12 text-green"><FileCheck2 className="size-[18px]" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{t.proof}</span><span className="block text-xs text-ink-3">Uploaded {fmtTime(t.sentAt ?? now)} · {t.proofKb} KB</span></span>
          <Eye className="size-[18px] text-ink-3" />
        </button>
        <button type="button" onClick={chat} className="mt-3 w-full rounded-[16px] border border-line bg-surface p-3.5 text-left">
          <span className="flex items-center gap-2.5">
            <Avatar name={mc.name} size={30} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{mc.name}</span><span className="block text-xs text-green">Online · typing…</span></span>
            <ChevronRight className="size-4 text-ink-3" />
          </span>
          <span className="mt-3 block rounded-[12px] bg-surface-3 px-3.5 py-3 text-[14px] leading-relaxed">
            {t.from === 'NGN' ? 'Transfer shows pending on my side, releasing as soon as it lands.' : 'SWIFT shows pending on my side, releasing as soon as it settles.'}
            <span className="mt-1 block text-right text-[11px] text-ink-3">{fmtTime(Math.min(now, (t.sentAt ?? now) + 6 * 60_000))}</span>
          </span>
        </button>
        <MBottomAction>
          <button type="button" onClick={chat} className={mBtn.ghost + ' bg-transparent'}><MessageCircle className="size-[18px]" />Message</button>
          <button type="button" onClick={() => setSureDispute(true)} className={mBtn.ghost}><ShieldAlert className="size-[18px]" />Raise dispute</button>
        </MBottomAction>
        <MSheet open={sureDispute} onClose={() => setSureDispute(false)} title="Raise a dispute?">
          <p className="text-sm leading-relaxed text-ink-2">Only dispute if {mc.name} hasn't released after the window closes, or the amount is wrong. A moderator will review your proof and escrow stays locked until a decision.</p>
          <div className="mt-5 flex gap-3">
            <button type="button" onClick={() => setSureDispute(false)} className={mBtn.ghost}>Keep waiting</button>
            <button type="button" onClick={() => { dispute(t.id); setSureDispute(false); toast('Dispute opened', { description: 'A moderator will reply within 30 minutes.' }) }} className={cn(mBtn.gold, 'bg-red text-white')}>Open dispute</button>
          </div>
        </MSheet>
      </div>
    )
  }

  // reserved — pay the merchant
  const left = Math.max(0, Math.round((t.createdAt + FX_PAY_MS - now) / 1000))
  const bank = payee(mc, t.from)
  const rows: [string, string, boolean?][] = [['Bank', bank.name], ['Account number', bank.number, true], ['Account name', bank.holder], ['SWIFT', bank.swift, true], ['Reference', t.id.split('-').slice(0, 3).join('-'), true]]
  return (
    <div>
      <MHeader back="/fx" title={short} right={<MIconBtn icon={MessageCircle} label="Message merchant" className="border-0 bg-transparent" onClick={chat} />} />
      <div className="rounded-[18px] border border-gold/30 bg-gold/[0.09] px-4 py-4 text-center">
        <p className="flex items-center justify-center gap-2 font-mono text-[30px] font-bold text-gold"><Clock className="size-6" />{mmss(left).replace(':', ' : ')}</p>
        <p className="mx-auto mt-1 max-w-[290px] text-[12.5px] leading-snug text-gold/90">Send your {t.from} before the window closes or escrow returns the {t.to === 'NGN' ? 'naira' : t.to} to the merchant.</p>
      </div>
      <FxSteps current={2} />
      <div className="flex items-center gap-3 rounded-[14px] border border-gold/25 bg-gold/[0.06] px-3.5 py-3">
        <Lock className="size-[18px] shrink-0 text-gold" />
        <span className="min-w-0"><span className="block text-[14px] font-semibold text-gold num">{got} reserved in escrow</span><span className="block text-xs text-ink-3">Held by our authorised financial partner · simulated</span></span>
      </div>
      <p className="mt-4 text-[14px] font-medium text-ink-2">Send {send} to</p>
      <div className="mt-2 rounded-[16px] border border-line bg-surface px-4">
        {rows.map(([l, v, mono], i) => (
          <button key={l} type="button" onClick={() => { copy(v.replace(/\s/g, '')); toast.success(`${l} copied`) }} className={cn('flex w-full items-center justify-between gap-3 py-3.5 text-left text-[13px]', i > 0 && 'border-t border-line')}>
            <span className="text-ink-3">{l}</span>
            <span className={cn('flex min-w-0 items-center gap-2 font-medium', mono && 'font-mono')}><span className="truncate">{v}</span><Copy className="size-3.5 shrink-0 text-gold" /></span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-red/30 bg-red/[0.08] px-4 py-3 text-[12.5px] leading-relaxed text-red">
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        <p>Always include the reference. Transfers without it take longer to match.</p>
      </div>
      <MBottomAction>
        <button type="button" onClick={() => setProofSheet(true)} className={mBtn.gold}><Check className="size-[18px]" />I have sent {fxFmt(t.from, t.amount)}</button>
      </MBottomAction>

      <MSheet open={proofSheet} onClose={() => setProofSheet(false)} title="Add proof of transfer">
        <p className="text-sm leading-relaxed text-ink-2">Upload the {t.from === 'NGN' ? 'bank receipt' : 'SWIFT confirmation'} so {mc.name} can match your payment. Marking as sent is only a claim — escrow releases when the merchant confirms.</p>
        <input ref={input} type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile({ name: f.name, kb: Math.max(1, Math.round(f.size / 1024)) }) }} />
        <button type="button" onClick={() => input.current?.click()} className={cn('mt-4 flex w-full items-center gap-3 rounded-[14px] border border-dashed px-4 py-4 text-left', file ? 'border-green/50 bg-green/[0.06]' : 'border-line-strong bg-surface-2')}>
          <span className={cn('grid size-10 place-items-center rounded-[10px]', file ? 'bg-green/15 text-green' : 'bg-gold/12 text-gold')}>{file ? <FileCheck2 className="size-[18px]" /> : <Upload className="size-[18px]" />}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{file ? file.name : 'Choose a file'}</span><span className="block text-xs text-ink-3">{file ? `${file.kb} KB · tap to change` : 'PDF or photo · up to 10 MB'}</span></span>
        </button>
        <button type="button" disabled={!file} onClick={() => { if (!file) return; markSent(t.id, file.name, file.kb); setProofSheet(false); toast.success('Payment marked as sent', { description: `${mc.name} has been notified.` }) }} className={cn(mBtn.gold, 'mt-4 w-full flex-none')}><Check className="size-[18px]" />Confirm I've sent {send}</button>
      </MSheet>
    </div>
  )
}

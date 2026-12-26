import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Banknote, Lock, MessageCircle, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, BackLink, Button, Row, Verified } from '@/components/ui'
import { Shine } from '@/components/fx'
import { fxFmt, useFxTrades } from '@/store/fxTrades'
import { mmss, sleep } from '@/lib/utils'
import { rateLabel, useFxQuote } from '@/m/markets/FxReview'

/** 16.1 — FX · Review & lock rate (escrow) */
export default function FxReview() {
  const nav = useNavigate()
  const open = useFxTrades((s) => s.open)
  const { m, from, to, amount, rate, recv, left } = useFxQuote()
  const [busy, setBusy] = useState(false)
  useTitle('Review exchange', m ? `${m.name} · ${from} → ${to} · escrow protected` : undefined)
  if (!m || from === to || m.status === 'offline') return <Navigate to="/fx" replace />

  const confirm = async () => {
    setBusy(true); await sleep(1100)
    const t = open({ desk: m.id, from, to, amount, rate })
    toast.success(`${fxFmt(to, t.recv)} reserved in escrow`, { description: `${m.name}'s funds are locked for ${t.id}.` })
    nav(`/fx/orders/${t.id}`, { replace: true })
  }

  return (
    <div>
      <BackLink to="/fx">Back to FX</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_400px] gap-6">
        <section className="card p-7">
          <h2 className="font-display text-[24px] font-bold">Lock your rate</h2>
          <p className="mt-1 text-sm text-ink-3">The merchant's {to === 'NGN' ? 'naira' : to} is reserved by an authorised financial partner the moment you confirm.</p>
          <div className="mt-6 flex items-center gap-4 border-t border-line pt-6">
            {([['YOU SEND', fxFmt(from, amount, 2), from, ''], ['YOU RECEIVE', fxFmt(to, recv, recv >= 1000 ? 0 : 2), to, 'text-green']] as const).map(([l, v, c, tone], i) => (
              <div key={l} className="contents">
                {i === 1 && <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-gold"><ArrowRight className="size-4" /></span>}
                <div className="min-w-0 flex-1 rounded-[14px] bg-surface-2 px-5 py-4">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">{l}</p>
                  <p className={`mt-1 truncate font-display text-[30px] font-bold num ${tone}`}>{v}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-3"><Banknote className="size-3.5" />{c}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-3 rounded-[12px] border border-gold/25 bg-gold/[0.08] px-5 py-3.5 text-sm font-semibold text-gold">
            <Lock className="size-4" /><span className="flex-1">Firm rate locked at {rateLabel(from, to, rate)} — expires in</span><span className="font-mono text-base">{mmss(left)}</span>
          </div>
          <div className="mt-6 border-t border-line pt-3">
            <Row label="Corridor" value={`${from} → ${to}`} />
            <Row label="Merchant" value={`${m.name} · ${m.trades.toLocaleString()} trades · ${m.completion}%`} />
            <Row label="Merchant fee" value="₦0.00" valueClass="text-green" />
            <Row label="BlackStreet fee" value="₦0.00" valueClass="text-green" />
            <Row label="Settlement window" value="30 minutes from confirmation" />
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <div className="flex items-center gap-3 border-b border-line pb-4">
              <Avatar name={m.name} size={44} />
              <div className="min-w-0"><p className="flex items-center gap-1.5 font-display text-[16px] font-semibold">{m.name}{m.verified && <Verified compact />}</p><p className="text-xs text-ink-3">{m.trades.toLocaleString()} trades · ~{m.eta} min average release</p></div>
            </div>
            <div className="grid grid-cols-3 pt-4 text-center">
              {[[`${m.completion}%`, 'Completion'], [`~${m.eta} min`, 'Release'], [String(m.disputes), 'Disputes']].map(([v, l]) => (
                <div key={l}><p className="font-display text-[16px] font-bold">{v}</p><p className="text-[11px] text-ink-3">{l}</p></div>
              ))}
            </div>
          </section>
          <div className="flex gap-3 rounded-[14px] border border-gold/30 bg-gold/[0.07] p-4">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-gold" />
            <div><p className="font-display text-[15px] font-semibold text-gold">Escrow protected</p><p className="mt-1 text-[13px] leading-relaxed text-gold/85">{fxFmt(to, Math.round(recv))} is reserved by an appropriately authorised financial partner before you send any {from === 'USD' ? 'dollars' : from}. If the merchant fails to release, a moderator decides and you are refunded. Simulated here.</p></div>
          </div>
          <Button block size="lg" icon={ShieldCheck} loading={busy} disabled={busy} onClick={confirm} className="group">{busy ? 'Opening escrow…' : 'Lock rate & open escrow'}<Shine /></Button>
          <Button block variant="outline" icon={MessageCircle} onClick={() => nav(`/messages?t=${m.id}`)}>Message merchant</Button>
        </div>
      </div>
    </div>
  )
}

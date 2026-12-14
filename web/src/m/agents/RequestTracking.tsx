import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Ban, Check, CheckCircle2, Circle, Clock, Copy, Handshake, Loader, Loader2, MessageCircle, RotateCcw, SearchX, Send, Wallet, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp, type AgentRequest } from '@/store/app'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { agentById } from '@/data/agents'
import { cn, copy, fmtTime, ngn } from '@/lib/utils'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'

const ORDER: AgentRequest['status'][] = ['sent', 'accepted', 'awaiting_payment', 'paid', 'funded']

export default function MRequestTracking() {
  const { reqId = '' } = useParams()
  const nav = useNavigate()
  const r = useApp((s) => s.agentRequests.find((x) => x.id === reqId))
  const advance = useApp((s) => s.advanceAgentRequest)
  const cancel = useApp((s) => s.cancelAgentRequest)
  const [sure, setSure] = useState(false)
  const a = r ? agentById(r.agentId) : undefined
  const svc = a?.services.find((x) => x.id === r?.serviceId)
  useTitle(`Request ${reqId}`)

  // Simulated agent side (mirrors desktop)
  useEffect(() => {
    if (!r) return
    if (r.status === 'sent') { const t = setTimeout(() => { advance(r.id); toast.success(`${a?.name} accepted your request`) }, 9000); return () => clearTimeout(t) }
    if (r.status === 'paid') { const t = setTimeout(() => { advance(r.id); toast.success(`Your ${r.platform.split(' — ')[0]} account has been funded`) }, 8000); return () => clearTimeout(t) }
  }, [r?.status]) // eslint-disable-line

  if (!r || !a) return (
    <div>
      <MHeader back="/agents" title="Request" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Request not found</p></div>
    </div>
  )
  const first = a.name.split(' ')[0]!
  const plat = r.platform.split(' — ')[0]!
  const total = r.ngn + r.fee
  const usd = (r.ngn / r.rate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const idx = ORDER.indexOf(r.status)
  const head = {
    sent: { tone: 'gold' as const, I: Clock, t: `Waiting for ${first}`, s: 'Agents usually accept within a few minutes.' },
    accepted: { tone: 'blue' as const, I: Handshake, t: `${first} accepted`, s: `Confirm the total of ${ngn(total)} to get payment details.` },
    awaiting_payment: { tone: 'gold' as const, I: Wallet, t: `Pay ${first} directly`, s: 'Send the exact amount, then tap “I have paid”.' },
    paid: { tone: 'blue' as const, I: Loader2, t: `${first} is funding ${plat}`, s: 'You’ll get a deposit screenshot in chat.' },
    funded: { tone: 'green' as const, I: CheckCircle2, t: `$${usd} credited`, s: `Your ${plat} account ${r.account.slice(-4)} has been funded.` },
    cancelled: { tone: 'red' as const, I: Ban, t: 'Request cancelled', s: 'No money moved.' },
  }[r.status]
  const steps = ['Request sent', `${first} accepted`, 'Amount agreed', 'You paid the agent', `${plat} funded`]

  return (
    <div>
      <MHeader back="/agents" title={`Request ${r.id.slice(-9)}`} right={<MIconBtn icon={MessageCircle} label={`Message ${first}`} className="border-0 bg-transparent" onClick={() => nav(`/messages?t=${a.id}`)} />} />
      <AnimatePresence mode="wait">
        <m.div key={r.status} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
          <div className="mt-2"><MStatusGlyph tone={head.tone}><head.I className={cn('size-9', r.status === 'paid' && 'animate-spin [animation-duration:2.5s]')} /></MStatusGlyph></div>
          <h2 className="mt-6 font-display text-[22px] font-bold tracking-[-0.01em]">{head.t}</h2>
          <p className="mx-auto mt-2 max-w-[320px] text-sm leading-relaxed text-ink-2">{head.s}</p>
        </m.div>
      </AnimatePresence>

      <ol className="mt-5 rounded-[16px] border border-line bg-surface px-4">
        {steps.map((t, i) => {
          const st = r.status === 'cancelled' ? (i === 0 ? 'done' : 'todo') : i <= idx ? 'done' : i === idx + 1 ? 'active' : 'todo'
          return (
            <li key={t} className={cn('flex items-center gap-3 py-3 text-[13px]', i > 0 && 'border-t border-line')}>
              <span className={cn('grid size-5 shrink-0 place-items-center rounded-full', st === 'done' ? 'bg-green/15 text-green' : st === 'active' ? 'bg-gold/15 text-gold' : 'bg-surface-3 text-ink-3')}>
                {st === 'done' ? <Check className="size-3" strokeWidth={3} /> : st === 'active' ? <Loader className="size-3 animate-[spin_3s_linear_infinite]" /> : <Circle className="size-2.5" />}
              </span>
              <span className={cn('flex-1 font-medium', st === 'todo' && 'text-ink-3')}>{t}</span>
              <span className="text-xs text-ink-3">{i === 0 ? fmtTime(r.createdAt) : st === 'done' ? 'Done' : st === 'active' ? 'Now' : ''}</span>
            </li>
          )
        })}
      </ol>

      {r.status === 'awaiting_payment' && (
        <div className="mt-3 rounded-[16px] border border-gold/40 bg-gold/[0.06] px-4">
          {[['Bank', 'Zenith Bank'], ['Account number', '2081 334 917'], ['Account name', a.name], ['Amount', ngn(total)]].map(([l, v], i) => (
            <div key={l} className={cn('flex items-center gap-2 py-3 text-[13px]', i > 0 && 'border-t border-gold/20')}>
              <span className="text-ink-3">{l}</span><span className="ml-auto font-medium">{v}</span>
              <button type="button" aria-label={`Copy ${l}`} onClick={() => { copy(v!.replace(/[₦,\s]/g, '')); toast.success('Copied', { description: v }) }} className="grid size-6 place-items-center text-gold"><Copy className="size-3.5" /></button>
            </div>
          ))}
        </div>
      )}

      <MDetails className="mt-3" rows={[
        ['Service', svc?.name ?? plat],
        ['Account', `${r.platform} · ${r.account}`, 'font-mono'],
        ['You send', ngn(r.ngn)],
        [`Agent fee (${svc?.fee ?? 0}%)`, ngn(r.fee)],
        ['Est. credited', `$${usd}`, 'text-gold'],
      ]} />

      <MBottomAction>
        {r.status === 'sent' && <>
          <button type="button" className={mBtn.ghost} onClick={() => setSure(true)}><X className="size-[18px]" />Cancel</button>
          <button type="button" className={mBtn.gold} onClick={() => nav(`/messages?t=${a.id}`)}><MessageCircle className="size-[18px]" />Message</button>
        </>}
        {r.status === 'accepted' && <button type="button" className={mBtn.gold} onClick={() => { advance(r.id); toast.success('Amount agreed', { description: ngn(total) }) }}><Handshake className="size-[18px]" />Confirm {ngn(total)}</button>}
        {r.status === 'awaiting_payment' && <button type="button" className={mBtn.gold} onClick={() => { advance(r.id); toast('Marked as paid', { description: `${first} has been notified.` }) }}><Send className="size-[18px]" />I have paid {first}</button>}
        {r.status === 'paid' && <button type="button" className={mBtn.ghost} onClick={() => nav(`/messages?t=${a.id}`)}><MessageCircle className="size-[18px]" />Message {first}</button>}
        {(r.status === 'funded' || r.status === 'cancelled') && <button type="button" className={mBtn.gold} onClick={() => nav(`/agents/${a.id}`)}><RotateCcw className="size-[18px]" />{r.status === 'funded' ? 'Request again' : 'New request'}</button>}
      </MBottomAction>

      <MSheet open={sure} onClose={() => setSure(false)} title="Cancel this request?">
        <p className="text-sm leading-relaxed text-ink-2">{first} hasn't accepted yet, so nothing has moved.</p>
        <div className="mt-5 flex gap-3"><button type="button" className={mBtn.ghost} onClick={() => setSure(false)}>Keep it</button><button type="button" className={cn(mBtn.gold, 'bg-red text-white')} onClick={() => { cancel(r.id); setSure(false); toast('Request cancelled') }}>Cancel request</button></div>
      </MSheet>
    </div>
  )
}

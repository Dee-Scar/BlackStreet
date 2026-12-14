import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Clock, MessageSquare, X, ExternalLink, Paperclip, SendHorizonal, Flag, Handshake, Banknote, CheckCircle2, Ban, Loader2, SearchX, FlaskConical } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp, type AgentRequest } from '@/store/app'
import { Avatar, Badge, Button, Empty, Modal, Panel, Row, type TLItem, type Tone } from '@/components/ui'
import { Shine } from '@/components/fx'
import { agentById } from '@/data/agents'
import { threads, useChat } from '@/data/messages'
import { cn, fmtDate, fmtTime, ngn } from '@/lib/utils'

const order: AgentRequest['status'][] = ['sent', 'accepted', 'awaiting_payment', 'paid', 'funded']
const badge: Record<AgentRequest['status'], { l: string; t: Tone }> = {
  sent: { l: 'Pending', t: 'amber' }, accepted: { l: 'Accepted', t: 'blue' }, awaiting_payment: { l: 'Awaiting payment', t: 'amber' }, paid: { l: 'Funding', t: 'blue' }, funded: { l: 'Completed', t: 'green' }, cancelled: { l: 'Cancelled', t: 'neutral' },
}

function Steps({ items }: { items: (TLItem & { sub?: string })[] }) {
  return (
    <ol>
      {items.map((it, i) => (
        <m.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="relative flex gap-4 pb-7 last:pb-0">
          {i < items.length - 1 && <span className={cn('absolute top-7 bottom-0 left-[11px] w-0.5', it.state === 'done' ? 'bg-green' : 'bg-line-strong')} />}
          <span className={cn('relative z-10 grid size-6 shrink-0 place-items-center rounded-full', it.state === 'done' ? 'bg-green text-on-gold' : it.state === 'active' ? 'bg-amber text-on-gold' : it.state === 'fail' ? 'bg-surface-3 text-ink-3' : 'bg-surface-3 text-ink-3')}>
            {it.state === 'done' ? <CheckCircle2 className="size-4" /> : it.state === 'active' ? <span className="size-2 animate-pulse rounded-full bg-on-gold" /> : it.state === 'fail' ? <X className="size-3" /> : <span className="size-1.5 rounded-full bg-ink-3" />}
          </span>
          <div className="-mt-0.5"><p className={cn('font-display text-[15px] font-semibold', it.state === 'todo' && 'text-ink-2')}>{it.title}</p><p className="mt-0.5 text-[13px] text-ink-3">{it.body}</p><p className={cn('mt-0.5 text-[11px]', it.state === 'active' ? 'font-semibold text-amber' : 'text-ink-3')}>{it.time}</p></div>
        </m.li>
      ))}
    </ol>
  )
}

export default function RequestTracking() {
  const { reqId = '' } = useParams()
  const nav = useNavigate()
  const r = useApp((s) => s.agentRequests.find((x) => x.id === reqId))
  const advance = useApp((s) => s.advanceAgentRequest)
  const cancel = useApp((s) => s.cancelAgentRequest)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [msg, setMsg] = useState('')
  const extra = useChat((s) => s.extra[r?.agentId ?? ''])
  const typing = useChat((s) => s.typing)
  const send = useChat((s) => s.send)
  const scroller = useRef<HTMLDivElement>(null)
  const a = r ? agentById(r.agentId) : undefined
  const svc = a?.services.find((x) => x.id === r?.serviceId)
  useTitle(`Request ${reqId}`, svc && a ? `${svc.name} · ${a.name}` : '')

  // simulate the agent's side of the flow
  useEffect(() => {
    if (!r) return
    if (r.status === 'sent') { const t = setTimeout(() => { advance(r.id); toast.success(`${a?.name} accepted your request`) }, 9000); return () => clearTimeout(t) }
    if (r.status === 'paid') { const t = setTimeout(() => { advance(r.id); toast.success(`Your ${r.platform.split(' — ')[0]} account has been funded`, { description: 'Deposit screenshot shared in chat.' }) }, 8000); return () => clearTimeout(t) }
  }, [r?.status]) // eslint-disable-line
  const base = threads.find((t) => t.id === r?.agentId)?.messages ?? []
  const msgs = [...base.slice(-3), ...(extra ?? [])]
  useEffect(() => { scroller.current?.scrollTo({ top: 1e6, behavior: 'smooth' }) }, [msgs.length, typing])

  if (!r || !a || !svc) return <div className="card"><Empty icon={SearchX} title="Request not found" action={<Button to="/agents">Browse agents</Button>} /></div>
  const idx = order.indexOf(r.status)
  const first = a.name.split(' ')[0]
  const plat = r.platform.split(' — ')[0]
  const total = r.ngn + r.fee
  const t0 = r.createdAt
  const st = (i: number): TLItem['state'] => (r.status === 'cancelled' ? (i < 2 ? 'done' : 'fail') : i < idx + 2 ? 'done' : i === idx + 2 ? 'active' : 'todo')
  const fmt = (t: number) => `${new Date(t).toDateString() === new Date().toDateString() ? 'Today' : fmtDate(t)} · ${fmtTime(t)}`
  const items = [
    { title: 'Request submitted', body: `You sent the request with your ${plat} account number and amount.`, time: fmt(t0) },
    { title: 'Agent notified', body: `${a.name} received the request.`, time: fmt(t0 + 4000) },
    { title: idx >= 1 ? 'Agent accepted' : 'Awaiting confirmation', body: idx >= 1 ? `${first} accepted and is ready to agree the final amount.` : 'The agent is reviewing your funding request.' },
    { title: 'Amount agreed', body: `Both parties confirm the final payable amount (${ngn(total)}) in chat.` },
    { title: 'Payment settled', body: `You pay ${first} directly, they fund ${plat} ${r.account} and share proof.` },
    { title: 'Request closed', body: 'Reference stored in your activity log.' },
  ].map((x, i) => ({ ...x, state: st(i), time: x.time ?? (st(i) === 'active' ? 'In progress' : st(i) === 'done' ? 'Done' : st(i) === 'fail' ? 'Cancelled' : 'Pending') }))

  const banner = {
    sent: { tone: 'amber', I: Clock, t: 'Awaiting agent confirmation', b: `${first} usually responds within ${a.response} minutes. You will be notified as soon as the request is accepted.` },
    accepted: { tone: 'blue', I: Handshake, t: 'Agree the final amount', b: `${first} accepted. Confirm ${ngn(total)} as the final payable amount, or adjust it in chat first.` },
    awaiting_payment: { tone: 'gold', I: Banknote, t: `Pay ${first} ${ngn(total)}`, b: `Send the agreed amount to ${first}'s account shared in chat, then mark it as paid here.` },
    paid: { tone: 'blue', I: Loader2, t: `${first} is funding your account`, b: `Payment marked as sent. ${first} is depositing into ${plat} ${r.account} now.` },
    funded: { tone: 'green', I: CheckCircle2, t: `${plat} account funded`, b: `${first} confirmed the deposit and shared proof. Reference ${r.id} is stored in your activity log.` },
    cancelled: { tone: 'neutral', I: Ban, t: 'Request cancelled', b: 'No money moved. You can submit a new request at any time.' },
  }[r.status]
  const ring: Record<string, string> = { amber: 'border-amber/70 bg-amber/[0.07]', blue: 'border-blue/60 bg-blue/[0.06]', gold: 'border-gold/70 bg-gold/[0.06]', green: 'border-green/60 bg-green/[0.06]', neutral: 'border-line bg-surface' }
  const dot: Record<string, string> = { amber: 'bg-amber text-on-gold', blue: 'bg-blue text-white', gold: 'bg-gold text-on-gold', green: 'bg-green text-on-gold', neutral: 'bg-surface-3 text-ink-2' }
  const submit = () => { if (!msg.trim()) return; send(r.agentId, msg.trim()); setMsg('') }

  return (
    <div>
      <AnimatePresence mode="wait">
        <m.section key={r.status} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('mb-6 flex items-center gap-4 rounded-[16px] border p-5', ring[banner.tone])}>
          <span className={cn('grid size-12 shrink-0 place-items-center rounded-full', dot[banner.tone])}><banner.I className={cn('size-6', r.status === 'paid' && 'animate-spin')} /></span>
          <div className="flex-1"><p className="font-display text-xl font-semibold">{banner.t}</p><p className="mt-0.5 text-[13px] text-ink-2">{banner.b}</p></div>
          <div className="flex gap-2.5">
            {r.status !== 'cancelled' && r.status !== 'funded' && <Button variant="outline" icon={MessageSquare} to={`/messages?t=${a.id}`}>Message agent</Button>}
            {r.status === 'sent' && <Button variant="destructive" icon={X} onClick={() => setCancelOpen(true)}>Cancel request</Button>}
            {r.status === 'accepted' && <Button icon={Handshake} className="group" onClick={() => { advance(r.id); toast.success('Amount agreed', { description: ngn(total) }) }}>Confirm {ngn(total)}<Shine /></Button>}
            {r.status === 'awaiting_payment' && <Button icon={CheckCircle2} className="group" onClick={() => { advance(r.id); toast('Marked as paid', { description: `${first} has been notified.` }) }}>I have paid {first}<Shine /></Button>}
            {r.status === 'funded' && <><Button variant="outline" to="/wallet/history">Activity log</Button><Button onClick={() => nav(`/agents/${a.id}`)}>Request again</Button></>}
            {r.status === 'cancelled' && <Button onClick={() => nav(`/agents/${a.id}`)}>New request</Button>}
          </div>
        </m.section>
      </AnimatePresence>

      <div className="split grid grid-cols-[minmax(0,1fr)_390px] gap-6">
        <div className="space-y-5">
          <Panel title="Request timeline"><Steps items={items} /></Panel>
          {r.status === 'sent' && (
            <div className="flex items-center justify-between rounded-[12px] border border-dashed border-line-strong px-4 py-3 text-xs text-ink-3">
              <span className="flex items-center gap-1.5"><FlaskConical className="size-3.5 text-gold" />Prototype: {first} accepts automatically in a few seconds.</span>
              <button onClick={() => advance(r.id)} className="font-semibold text-gold hover:underline">Accept now</button>
            </div>
          )}
        </div>
        <div className="space-y-5">
          <Panel title="Request details" action={<Badge tone={badge[r.status].t} icon={r.status === 'sent' ? Clock : undefined}>{badge[r.status].l}</Badge>}>
            <div className="text-[13px]">
              <Row className="py-1.5" label="Reference" value={<span className="font-mono">{r.id}</span>} /><Row className="py-1.5" label="Service" value={svc.name} />
              <Row className="py-1.5" label="You send" value={ngn(r.ngn)} /><Row className="py-1.5" label={`${plat} account`} value={`${r.platform.split(' — ')[1] ?? plat} · ${r.account}`} />
              <Row className="py-1.5" label="Account name" value={<span className="font-mono">{r.accountName}</span>} /><Row className="py-1.5" label="Estimated total" value={ngn(total)} />
              <Row className="py-1.5" label="Submitted" value={`${fmtDate(r.createdAt)} · ${fmtTime(r.createdAt)} WAT`} />
            </div>
          </Panel>
          <section className="card overflow-hidden">
            <header className="flex items-center gap-3 border-b border-line px-4 py-3"><Avatar name={a.name} size={34} online={a.online} /><div className="flex-1"><p className="text-sm font-semibold">{a.name}</p><p className={cn('text-[11px]', a.online ? 'text-green' : 'text-ink-3')}>{a.online ? 'Online' : 'Offline'}</p></div><button onClick={() => nav(`/messages?t=${a.id}`)} aria-label="Open chat"><ExternalLink className="size-4 text-ink-3 hover:text-ink" /></button></header>
            <div ref={scroller} className="max-h-[280px] space-y-3 overflow-y-auto p-4">
              {msgs.length === 0 && <p className="py-6 text-center text-xs text-ink-3">Say hello — keep every agreement in this chat.</p>}
              {msgs.map((x) => x.from === 'system' ? <p key={x.id} className="text-center text-[11px] text-ink-3">{x.text}</p> : (
                <m.div key={x.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn('max-w-[78%] rounded-[12px] px-3.5 py-2.5 text-[13px]', x.from === 'me' ? 'ml-auto bg-gold text-on-gold' : 'bg-surface-3')}>
                  {x.text}<p className={cn('mt-1 text-[10px]', x.from === 'me' ? 'text-on-gold/60' : 'text-ink-3')}>{x.at}</p>
                </m.div>
              ))}
              {typing === r.agentId && <div className="flex w-14 gap-1 rounded-[12px] bg-surface-3 px-3 py-3">{[0, 1, 2].map((i) => <m.span key={i} className="size-1.5 rounded-full bg-ink-3" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} />)}</div>}
            </div>
            <div className="flex items-center gap-2 border-t border-line px-4 py-2.5">
              <Paperclip className="size-4 text-ink-3" />
              <input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Write a message…" className="flex-1 bg-transparent py-1.5 text-sm outline-none placeholder:text-ink-3" />
              <button onClick={submit} disabled={!msg.trim()} className="text-gold disabled:text-ink-3" aria-label="Send"><SendHorizonal className="size-4" /></button>
            </div>
          </section>
          <div className="card p-5">
            <p className="font-display font-semibold">Something wrong?</p>
            <p className="mt-1.5 text-[13px] text-ink-3">If the agent stops responding or the deposit was not delivered as described, raise a dispute within 14 days. BlackStreet mediates introductions; it does not refund funds it never held.</p>
            <Button block variant="outline" icon={Flag} className="mt-4" onClick={() => toast('Dispute raised', { description: `Our trust team will contact you about ${r.id} within 24 hours.` })}>Raise a dispute</Button>
          </div>
        </div>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <h3 className="font-display text-[22px] font-bold">Cancel this request?</h3>
        <p className="mt-2 text-sm text-ink-2">{first} has not accepted yet, so nothing has been paid. You can submit a new request at any time.</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setCancelOpen(false)}>Keep request</Button><Button variant="destructive" onClick={() => { cancel(r.id); setCancelOpen(false); toast('Request cancelled') }}>Cancel request</Button></div>
      </Modal>
    </div>
  )
}

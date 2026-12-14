import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ChevronRight, Send, MessageSquare, Bookmark, Flag, CircleCheck, CircleMinus, CheckCircle2, Clock, Ban, Star, TriangleAlert, UserX } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Badge, Button, Empty, LinkMore, Modal, Panel, Row, Tag, Textarea, Verified, Radio } from '@/components/ui'
import { NumberTicker, Shine, Stagger, Item } from '@/components/fx'
import { agentById } from '@/data/agents'
import { cn, ngn } from '@/lib/utils'

const reviews = [
  { n: 'Adeola O.', w: '2 days ago', t: '“Fast and completely transparent. Sent the Exness deposit screenshot before I even asked.”' },
  { n: 'Musa K.', w: '1 week ago', t: '“Third time using this agent for payouts. Fees are exactly as listed, no surprises.”' },
  { n: 'Ifeoma C.', w: '2 weeks ago', t: '“Responded at 11pm on a Sunday and had my account funded in minutes.”' },
  { n: 'Tunde B.', w: '3 weeks ago', t: '“Clear communication. Confirmed the final amount in chat before I paid.”' },
]

export default function AgentProfile() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const a = agentById(id)
  const saved = useApp((s) => s.following.includes('agent:' + id))
  const toggle = useApp((s) => s.toggleFollow)
  const [all, setAll] = useState(false)
  const [report, setReport] = useState(false)
  const [reason, setReason] = useState(0)
  useTitle(a?.name ?? 'Agent', 'Payment Agents / Agent profile')
  if (!a) return <div className="card"><Empty icon={UserX} title="Agent not found" action={<Button to="/agents">Browse agents</Button>} /></div>
  const firstAvail = a.services.find((s) => s.status === 'available')
  const bars = [88, 9, 2, 1, 0]

  return (
    <div>
      <nav className="mb-5 flex items-center gap-2 text-[13px] text-ink-3"><Link to="/agents" className="hover:text-ink">Payment Agents</Link><ChevronRight className="size-3.5" /><span>{a.mode.includes('funding') ? 'Funding agent' : 'Payout agent'}</span><ChevronRight className="size-3.5" /><span className="text-gold">{a.name}</span></nav>
      <m.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card gold-glow mb-6 flex items-center gap-6 p-6">
        <Avatar name={a.name} size={86} online={a.online} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3"><h2 className="font-display text-[28px] font-bold">{a.name}</h2><Verified />{a.online ? <Badge tone="green" pulse>Available now</Badge> : <Badge>Offline</Badge>}</div>
          <p className="mt-1 text-sm text-ink-3">{a.handle} · {a.mode} · {a.country} · Member since {a.since}</p>
          <Stagger className="mt-4 flex gap-8">
            {[
              ['Rating', <NumberTicker value={a.rating} format={(n) => n.toFixed(1)} />, `${a.reviews} reviews`, 'text-gold'],
              ['Completed', <NumberTicker value={a.funded} />, 'fundings', ''],
              ['Response', `~${a.response} min`, 'average', ''],
              ['Success rate', <NumberTicker value={a.success} format={(n) => n.toFixed(1) + '%'} />, 'last 90 days', 'text-green'],
            ].map(([l, v, s, c]) => <Item key={l as string}><p className="text-[11px] text-ink-3">{l}</p><p className="flex items-baseline gap-2"><span className={cn('font-display text-xl font-bold', c as string)}>{v}</span><span className="text-[11px] text-ink-3">{s}</span></p></Item>)}
          </Stagger>
        </div>
        <div className="flex flex-col items-end gap-3">
          <Button size="lg" icon={Send} className="group" disabled={!firstAvail} onClick={() => firstAvail && nav(`/agents/${a.id}/fund/${firstAvail.id}`)}>Request a service<Shine /></Button>
          <div className="flex gap-2.5">
            <Button variant="outline" icon={MessageSquare} to={`/messages?t=${a.id}`}>Message</Button>
            <Button variant="outline" icon={Bookmark} className={cn(saved && 'border-gold/70 text-gold')} onClick={() => { toggle('agent:' + a.id); toast(saved ? 'Removed from saved agents' : 'Agent saved') }}>{saved ? 'Saved' : 'Save'}</Button>
            <Button variant="outline" icon={Flag} onClick={() => setReport(true)}>Report</Button>
          </div>
        </div>
      </m.section>

      <div className="split grid grid-cols-[minmax(0,1fr)_370px] gap-6">
        <div className="space-y-5">
          <Panel title="About this agent">
            <p className="text-sm leading-relaxed text-ink-2">{a.about}</p>
            <div className="mt-4 flex items-center gap-2"><span className="text-xs text-ink-3">Languages</span>{a.languages.map((l) => <Tag key={l}>{l}</Tag>)}</div>
          </Panel>
          <Panel title="Service listings" action={<span className="text-[13px] font-semibold text-gold">{a.services.filter((s) => s.status !== 'unavailable').length} active</span>} bodyClass="space-y-3">
            {a.services.map((s, i) => (
              <m.div key={s.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className={cn('rounded-[12px] border border-line bg-surface-2 p-4 transition-colors', s.status !== 'unavailable' && 'hover:border-line-strong')}>
                <div className="flex items-center justify-between"><p className="font-display text-[16px] font-semibold">{s.name}</p>
                  {s.status === 'available' ? <Badge tone="green" icon={CheckCircle2}>Available</Badge> : s.status === 'busy' ? <Badge tone="amber" icon={Clock}>Busy</Badge> : <Badge icon={Ban}>Unavailable</Badge>}</div>
                <p className="mt-1.5 text-[13px] text-ink-3">{s.desc}</p>
                <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
                  <div className="flex gap-6 text-sm"><div><p className="text-[11px] text-ink-3">Fee</p><p className="font-medium">{s.fee}%</p></div><div><p className="text-[11px] text-ink-3">Turnaround</p><p className="font-medium">{s.turnaround}</p></div><div><p className="text-[11px] text-ink-3">Limits</p><p className="font-medium num">{ngn(s.min, 0)} – {ngn(s.max, 0)}</p></div></div>
                  {s.status === 'unavailable' ? <span className="px-4 text-sm text-ink-3">Unavailable</span> : <Button variant="outline" onClick={() => nav(`/agents/${a.id}/fund/${s.id}`)}>Request</Button>}
                </div>
              </m.div>
            ))}
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Verification" bodyClass="space-y-3.5">
            {[['Government ID', 'Verified 12 Mar 2023', true], ['Proof of address', 'Verified 12 Mar 2023', true], ['Liveness check', 'Verified 04 Jan 2026', true], ['Bank account', 'Verified 18 Mar 2023', true], ['Business registration', 'Not submitted', false]].map(([t, s, ok]) => (
              <div key={t as string} className="flex gap-3">{ok ? <CircleCheck className="mt-0.5 size-4 text-green" /> : <CircleMinus className="mt-0.5 size-4 text-ink-3" />}<div><p className="text-sm font-medium">{t as string}</p><p className="text-[11px] text-ink-3">{s as string}</p></div></div>
            ))}
          </Panel>
          <Panel title="Availability">
            <Row label="Monday – Friday" value="08:00 – 19:00 WAT" /><Row label="Saturday" value="10:00 – 15:00 WAT" /><Row label="Sunday" value="Closed" valueClass="text-ink-3" />
          </Panel>
          <Panel title="Reviews" action={<LinkMore onClick={() => setAll((v) => !v)}>{all ? 'Show less' : `See all ${a.reviews}`}</LinkMore>}>
            <div className="flex items-center gap-5 border-b border-line pb-4">
              <div className="text-center"><p className="font-display text-[40px] font-bold text-gold">{a.rating.toFixed(1)}</p><div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={cn('size-3', i < Math.round(a.rating) ? 'fill-gold text-gold' : 'text-ink-3')} />)}</div></div>
              <div className="flex-1 space-y-1">
                {bars.map((p, i) => <div key={i} className="flex items-center gap-2 text-[10px] text-ink-3"><span className="w-2">{5 - i}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3"><m.span className="block h-full rounded-full bg-gold" initial={{ width: 0 }} whileInView={{ width: `${p}%` }} viewport={{ once: true }} transition={{ duration: 0.8, delay: i * 0.08 }} /></span><span className="w-7 text-right">{p}%</span></div>)}
              </div>
            </div>
            {reviews.slice(0, all ? 4 : 2).map((r) => (
              <m.div layout key={r.n} className="pt-4"><div className="flex items-center gap-2.5"><Avatar name={r.n} size={26} /><span className="text-sm font-semibold">{r.n}</span><span className="ml-auto text-[11px] text-ink-3">{r.w}</span></div><p className="mt-2 text-[13px] text-ink-2">{r.t}</p></m.div>
            ))}
          </Panel>
          <div className="rounded-[16px] border border-amber/70 bg-amber/[0.06] p-5">
            <p className="flex items-center gap-2 font-display font-semibold text-amber"><TriangleAlert className="size-4" />Stay safe</p>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-2">Keep all communication and agreements inside BlackStreet. We can only assist with disputes for requests raised on the platform. BlackStreet does not hold or transmit funds for agent services.</p>
          </div>
        </div>
      </div>

      <Modal open={report} onClose={() => setReport(false)}>
        <h3 className="font-display text-[22px] font-bold">Report {a.name}</h3>
        <p className="mt-1.5 text-sm text-ink-2">Reports are reviewed by the trust team within 24 hours. The agent is not told who reported them.</p>
        <div className="mt-5 space-y-2">
          {['Asked me to pay outside BlackStreet', 'Did not deliver the service', 'Fees different from the listing', 'Abusive or threatening behaviour', 'Something else'].map((t, i) => (
            <button key={t} onClick={() => setReason(i)} className={cn('flex w-full items-center gap-3 rounded-[10px] border px-4 py-3 text-left text-sm', reason === i ? 'border-gold bg-gold/[0.06]' : 'border-line bg-surface-2')}><Radio on={reason === i} />{t}</button>
          ))}
        </div>
        <div className="mt-4"><Textarea placeholder="Add details (optional)" rows={3} /></div>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setReport(false)}>Cancel</Button><Button variant="destructive" icon={Flag} onClick={() => { setReport(false); toast.success('Report submitted', { description: 'Reference BS-RPT-' + Math.floor(Math.random() * 90000 + 10000) }) }}>Submit report</Button></div>
      </Modal>
    </div>
  )
}

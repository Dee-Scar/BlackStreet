import { useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { ArrowDownLeft, ChevronRight, Globe, Info, Layers, MessageCircle, SearchX, Share2, Star, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, Verified } from '@/components/ui'
import { MBottomAction, MHeader, MIconBtn } from '@/components/mobile'
import { agentById } from '@/data/agents'
import { cn } from '@/lib/utils'
import { mBtn } from '@/m/p2p/shared'

const REVIEWS = [
  { name: 'Ifeanyi E.', text: 'Funded my Exness account in six minutes on a Sunday night. Sends proof of deposit every time.' },
  { name: 'Kemi A.', text: 'Clear rate up front and the payout hit my bank before I finished my tea.' },
]

export default function MAgentProfile() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const a = agentById(id)
  useTitle(a?.name ?? 'Agent')
  if (!a) return (
    <div>
      <MHeader back="/agents" title="Agent" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Agent not found</p></div>
    </div>
  )
  const first = a.name.split(' ')[0]
  const primary = a.services.find((s) => s.status === 'available') ?? a.services[0]!
  const share = async () => {
    const url = location.href
    if (navigator.share) { try { await navigator.share({ title: a.name, url }) } catch { /* dismissed */ } }
    else { await navigator.clipboard?.writeText(url); toast.success('Link copied') }
  }
  const icon = (name: string) => (/withdraw/i.test(name) ? ArrowDownLeft : /alipay|wise|e-wallet/i.test(name) ? Globe : Wallet)

  return (
    <div>
      <MHeader back title="Agent" right={<MIconBtn icon={Share2} label="Share agent" className="border-0 bg-transparent" onClick={share} />} />
      <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[18px] border border-line bg-surface p-4">
        <div className="flex items-center gap-3.5">
          <Avatar name={a.name} size={52} online={a.online} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-display text-[19px] font-bold"><span className="truncate">{a.name}</span><Verified compact /></p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-3"><Layers className="size-3.5 shrink-0" />{a.platforms.join(' · ')}</p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-4">
          {[[String(a.rating), 'Rating'], [a.funded.toLocaleString(), 'Funded'], [`${a.response} min`, 'Avg credit'], [`₦${Math.max(1, Math.round(a.funded / 250))}m`, 'Bond']].map(([v, l], i) => (
            <div key={l} className={cn(i === 3 && 'text-right')}><p className="font-display text-[15px] font-bold num">{v}</p><p className="mt-0.5 text-[11px] text-ink-3">{l}</p></div>
          ))}
        </div>
      </m.section>

      <p className="mt-5 mb-2 text-[13px] text-ink-2">What this agent handles</p>
      <div className="space-y-2.5">
        {a.services.map((s) => {
          const I = icon(s.name)
          const off = s.status === 'unavailable'
          return (
            <button key={s.id} type="button" disabled={off} onClick={() => nav(`/agents/${a.id}/fund/${s.id}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-left active:bg-surface-2 disabled:opacity-50">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-gold"><I className="size-[18px]" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{s.name}</span><span className="block truncate text-xs text-ink-3">{s.fee}% · {off ? 'unavailable right now' : s.status === 'busy' ? 'busy — slower than usual' : s.turnaround.toLowerCase()}</span></span>
              <ChevronRight className="size-4 text-ink-3" />
            </button>
          )
        })}
      </div>

      {REVIEWS.slice(0, 1).map((r) => (
        <div key={r.name} className="mt-3 rounded-[14px] border border-line bg-surface p-4">
          <div className="flex items-center gap-2.5"><Avatar name={r.name} size={28} /><p className="flex-1 text-sm font-semibold">{r.name}</p><span className="flex gap-0.5 text-gold">{Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-3.5" fill={i < Math.round(a.rating) ? 'currentColor' : 'none'} />)}</span></div>
          <p className="mt-2.5 text-[13px] leading-relaxed text-ink-2">“{r.text}”</p>
        </div>
      ))}

      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-blue/30 bg-blue/[0.08] p-3.5">
        <Info className="mt-0.5 size-4 shrink-0 text-blue" />
        <div><p className="text-sm font-semibold text-blue">Introduction only</p><p className="mt-0.5 text-xs leading-relaxed text-blue/85">BlackStreet verifies and introduces agents. You settle directly with {first} — keep every message on BlackStreet so we can help if something goes wrong.</p></div>
      </div>

      <MBottomAction>
        <button type="button" className={mBtn.ghost} onClick={() => nav(`/messages?t=${a.id}`)}><MessageCircle className="size-[18px]" />Message</button>
        <button type="button" className={mBtn.gold} onClick={() => nav(`/agents/${a.id}/fund/${primary.id}`)}>Fund wallet</button>
      </MBottomAction>
    </div>
  )
}

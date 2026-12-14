import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { FileText, Lock, Banknote, CheckCircle2, Search, Send, MessagesSquare, Handshake, ArrowRight } from 'lucide-react'
import { MBottomAction, MSwitch } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { AuthScreen, AuthHead } from '@/m/auth/shared'
import { cn } from '@/lib/utils'

const flows = {
  p2p: {
    tone: 'text-green bg-green/12', badge: 'Escrow protected', title: 'P2P trading', sub: 'Buy or sell crypto with another verified user.',
    steps: [
      { icon: FileText, t: 'You open an order', b: 'The rate and amount are locked for 15 minutes.' },
      { icon: Lock, t: 'Crypto is reserved', b: 'An authorised financial partner holds it — not the seller, not you.' },
      { icon: Banknote, t: 'You pay the seller', b: 'Bank transfer, with the exact reference shown in-app.' },
      { icon: CheckCircle2, t: 'Escrow releases', b: 'Seller confirms, or a moderator decides within 24 hours.' },
    ],
  },
  agents: {
    tone: 'text-blue bg-blue/12', badge: 'Introduction only', title: 'Payment agents', sub: 'Fund or cash out a trading wallet through a vetted agent.',
    steps: [
      { icon: Search, t: 'You pick an agent', b: 'Verified, rated, with fees and platforms listed upfront.' },
      { icon: Send, t: 'You send a request', b: 'Amount, platform and your trading account number.' },
      { icon: MessagesSquare, t: 'You agree in chat', b: 'The agent confirms the final figure before anything moves.' },
      { icon: Handshake, t: 'You settle directly', b: 'You pay the agent. BlackStreet never holds or moves this money.' },
    ],
  },
}
const glance: [string, string, string][] = [
  ['Who holds the money', 'Financial partner, in escrow', 'Nobody — you pay the agent'],
  ['Who you pay', 'The seller, by transfer', 'The agent, by transfer'],
  ['If something goes wrong', 'Dispute — escrow is frozen', 'Dispute — we mediate'],
]

export default function HowItWorks() {
  const nav = useNavigate()
  const [tab, setTab] = useState<'p2p' | 'agents'>('p2p')
  const f = flows[tab]
  return (
    <AuthScreen>
      <AuthHead back="/" title="How BlackStreet works" sub="Two ways to move money — and exactly who holds it at each step." />
      <div className="mt-5"><MSwitch options={[{ value: 'p2p', label: 'P2P escrow' }, { value: 'agents', label: 'Agents' }]} value={tab} onChange={setTab} /></div>
      <AnimatePresence mode="wait">
        <m.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="mt-4 rounded-[16px] border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-[17px] font-bold">{f.title}</p>
            <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', f.tone)}>{f.badge}</span>
          </div>
          <p className="mt-0.5 text-[13px] text-ink-3">{f.sub}</p>
          <ol className="mt-3">
            {f.steps.map((s, i) => (
              <li key={s.t} className="relative flex gap-3.5 py-3">
                {i < f.steps.length - 1 && <span aria-hidden className="absolute top-[46px] bottom-[-10px] left-[17px] w-px bg-line" />}
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', f.tone)}><s.icon className="size-4" /></span>
                <div>
                  <p className="text-[14.5px] font-semibold"><span className="mr-1.5 text-ink-3">{i + 1}.</span>{s.t}</p>
                  <p className="mt-0.5 text-[13px] leading-snug text-ink-3">{s.b}</p>
                </div>
              </li>
            ))}
          </ol>
        </m.div>
      </AnimatePresence>
      <p className="mt-6 text-[11px] font-semibold tracking-[0.14em] text-ink-3">AT A GLANCE</p>
      <div className="mt-3 divide-y divide-line rounded-[16px] border border-line bg-surface">
        {glance.map(([q, a, b]) => (
          <div key={q} className="px-4 py-3">
            <p className="text-[13px] font-medium text-ink-2">{q}</p>
            <p className="mt-1.5 flex gap-2 text-[13px]"><span className="w-12 shrink-0 text-green">P2P</span><span className="text-ink-3">{a}</span></p>
            <p className="mt-1 flex gap-2 text-[13px]"><span className="w-12 shrink-0 text-blue">Agents</span><span className="text-ink-3">{b}</span></p>
          </div>
        ))}
      </div>
      <MBottomAction>
        <button type="button" className={mBtn.gold} onClick={() => nav('/signup')}><ArrowRight className="size-[18px]" />Create account</button>
      </MBottomAction>
    </AuthScreen>
  )
}

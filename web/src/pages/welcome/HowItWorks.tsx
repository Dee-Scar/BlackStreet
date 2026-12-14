import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ShieldCheck, Users, FileText, Lock, Banknote, CheckCircle2, Search, Send, MessagesSquare, Handshake, ArrowRight, Compass } from 'lucide-react'
import { PublicNav, PrototypeFooter } from './PublicChrome'
import { Badge, Button, IconBox } from '@/components/ui'
import { SplitHeadline, useScrollReveal, Shine, Magnetic, GridBackdrop } from '@/components/fx'

const p2p = [
  { icon: FileText, t: 'You open an order', b: 'The rate and amount are locked for 15 minutes.' },
  { icon: Lock, t: 'Crypto is reserved', b: 'An authorised financial partner holds it — not the seller, not you.' },
  { icon: Banknote, t: 'You pay the seller', b: 'Bank transfer, with the exact reference shown in-app.' },
  { icon: CheckCircle2, t: 'Escrow releases', b: 'Seller confirms, or a moderator decides within 24 hours.' },
]
const agents = [
  { icon: Search, t: 'You pick an agent', b: 'Verified, rated, with fees and platforms listed upfront.' },
  { icon: Send, t: 'You send a request', b: 'Amount, platform and your trading account number.' },
  { icon: MessagesSquare, t: 'You agree in chat', b: 'The agent confirms the final figure before anything moves.' },
  { icon: Handshake, t: 'You settle directly', b: 'You pay the agent. BlackStreet never holds or moves this money.' },
]
const glance = [
  ['Who holds the money', 'Authorised financial partner, in escrow', 'Nobody — you pay the agent directly'],
  ['Who you pay', 'The seller, via bank transfer', 'The agent, via bank transfer'],
  ['What BlackStreet does', 'Reserves and releases the crypto', 'Introduces and verifies the agent'],
  ['If something goes wrong', 'Raise a dispute — escrow is frozen', 'Raise a dispute — we mediate, we cannot refund'],
]

function Column({ id, tone, icon, title, sub, badge, steps }: { id: string; tone: 'green' | 'blue'; icon: typeof ShieldCheck; title: string; sub: string; badge: string; steps: typeof p2p }) {
  return (
    <div id={id} data-reveal className="card scroll-mt-28 p-7">
      <div className="flex items-start gap-4 border-b border-line pb-6">
        <IconBox icon={icon} tone={tone} size={40} />
        <div className="flex-1">
          <h2 className="font-display text-[21px] font-semibold">{title}</h2>
          <p className="text-sm text-ink-3">{sub}</p>
        </div>
        <Badge tone={tone}>{badge}</Badge>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.t} className="group flex gap-4 border-b border-line py-5 last:border-0">
            <IconBox icon={s.icon} tone={tone} size={30} className="rounded-full transition-transform duration-300 group-hover:scale-110" />
            <div className="flex-1">
              <p className="font-display text-[15px] font-semibold">{s.t}</p>
              <p className="mt-0.5 text-[13px] text-ink-3">{s.b}</p>
            </div>
            <span className="font-mono text-xs text-ink-3">0{i + 1}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function HowItWorks() {
  const ref = useScrollReveal<HTMLDivElement>()
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 300)
  }, [hash])

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main ref={ref} className="relative flex-1 overflow-hidden">
        <GridBackdrop className="opacity-60" />
        <div className="relative mx-auto max-w-[1240px] px-6 pt-16 pb-20">
          <div className="text-center">
            <SplitHeadline text="Two marketplaces. Two very different promises." className="font-display text-[44px] font-extrabold tracking-[-0.04em]" />
            <p className="mt-3 text-lg text-ink-2">Read this once and you will never be confused about where your money sits.</p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-5">
            <Column id="p2p" tone="green" icon={ShieldCheck} title="P2P marketplace" sub="Buying or selling crypto with another BlackStreet user." badge="Escrow protected" steps={p2p} />
            <Column id="agents" tone="blue" icon={Users} title="Payment agent marketplace" sub="Hiring a verified person to fund or cash out your trading wallet." badge="Introduction only" steps={agents} />
          </div>

          <div id="glance" data-reveal className="card mt-8 scroll-mt-28 overflow-hidden">
            <div className="grid grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)] border-b border-line bg-surface-2 text-sm">
              <div className="px-5 py-4 text-xs font-semibold text-ink-3">At a glance</div>
              <div className="flex items-center gap-2 border-l border-line px-5 py-4 font-display font-semibold text-green"><span className="size-2 rounded-full bg-green" />P2P marketplace</div>
              <div className="flex items-center gap-2 border-l border-line px-5 py-4 font-display font-semibold text-blue"><span className="size-2 rounded-full bg-blue" />Payment agents</div>
            </div>
            {glance.map(([a, b, c], i) => (
              <div key={a} className="grid grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)] border-b border-line text-sm transition-colors last:border-0 hover:bg-surface-2/60">
                <div className="px-5 py-3.5 text-ink-2">{a}</div>
                <div className={`border-l border-line px-5 py-3.5 ${i === 3 ? 'text-green' : ''}`}>{b}</div>
                <div className={`border-l border-line px-5 py-3.5 ${i === 3 ? 'text-amber' : ''}`}>{c}</div>
              </div>
            ))}
          </div>

          <div data-reveal className="mt-8 flex justify-center gap-3">
            <Magnetic><Button to="/signup" size="lg" icon={ArrowRight} className="group">Create a free account<Shine /></Button></Magnetic>
            <Button to="/onboarding/focus" size="lg" variant="outline" icon={Compass}>Choose where to start</Button>
          </div>
        </div>
      </main>
      <PrototypeFooter />
    </div>
  )
}

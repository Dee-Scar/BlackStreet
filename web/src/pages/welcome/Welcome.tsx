import { m } from 'motion/react'
import { ArrowRight, Play, Users, ShieldCheck, CheckCircle2, Wallet, Check } from 'lucide-react'
import { PublicNav, PrototypeFooter } from './PublicChrome'
import { Button, Badge, IconBox } from '@/components/ui'
import { Aurora, FloatingCoins, Sparkles } from '@/components/welcomeArt'
import { GridBackdrop, SplitHeadline, Spotlight, Magnetic, Shine, Stagger, Item, Marquee, NumberTicker } from '@/components/fx'

const features = [
  { icon: Wallet, tone: 'gold' as const, title: 'BlackStreet Wallet', badge: 'Central wallet', btone: 'gold' as const, body: 'One naira balance with available, reserved and pending shown separately, so you always know what you can actually spend.', points: ['Available ₦2,480,500', 'Reserved ₦860,000', 'Pending ₦145,000'], check: 'text-gold' },
  { icon: ShieldCheck, tone: 'green' as const, title: 'P2P with escrow', badge: 'Escrow protected', btone: 'green' as const, body: 'Open an order and the seller’s crypto is reserved by an authorised financial partner until you both confirm — or a moderator decides.', points: ['Funds reserved on order', 'Released on confirmation', 'Disputes reviewed in 24h'], check: 'text-green' },
  { icon: Users, tone: 'blue' as const, title: 'Payment agents', badge: 'Introduction only', btone: 'blue' as const, body: 'Verified people who fund or cash out Exness, Deriv, JustMarkets and Alipay for you. BlackStreet introduces and verifies them — you settle directly.', points: ['Vetted and rated', 'Fees quoted upfront', 'You pay the agent direct'], check: 'text-blue' },
]

const tickers = ['USD/NGN 1,612.50 ▲0.4%', 'USDT/NGN 1,611.80 ▲0.2%', 'BTC ₦152.4M ▲1.8%', 'GHS/NGN 104.20 ▼0.1%', 'KES/NGN 12.48 ▲0.3%', 'ETH ₦5.62M ▲2.1%', 'ZAR/NGN 88.10 ▼0.2%', 'EUR/NGN 1,748.90 ▲0.5%']

const COINS = [
  { l: '₦', x: 1, y: 22, s: 64, d: 0 },
  { l: '$', x: 9, y: 58, s: 46, d: 1.2 },
  { l: '₿', x: 90, y: 14, s: 58, d: 0.6 },
  { l: '₮', x: 93, y: 56, s: 44, d: 1.8 },
  { l: '£', x: 83, y: 82, s: 34, d: 2.4 },
  { l: '€', x: 4, y: 86, s: 32, d: 3 },
]

export default function Welcome() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav />
      <main className="relative isolate flex-1 overflow-hidden grain">
        <Aurora className="absolute" />
        <GridBackdrop />
        <section className="relative mx-auto max-w-[1160px] px-6 pt-16 pb-14 text-center">
          <FloatingCoins coins={COINS} />
          <Sparkles points={[[8, 12, 12], [93, 18, 10], [14, 78, 9], [88, 74, 12], [4, 46, 8], [97, 50, 7]]} />
          <m.div initial={{ opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, delay: 0.1 }}
            className="mx-auto inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold-soft px-4 py-1.5 text-[13px] font-medium text-gold">
            <ShieldCheck className="size-4" /> Escrow-protected P2P · verified payment agents · trading communities
          </m.div>

          <SplitHeadline text={'Move money with people\nyou can actually verify.'} delay={0.15}
            className="mt-8 font-display text-[64px] leading-[1.02] font-extrabold tracking-[-0.045em]" />

          <m.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.7 }}
            className="mx-auto mt-6 max-w-[720px] text-lg leading-relaxed text-ink-2">
            BlackStreet is where African traders swap naira for crypto under escrow protection, hire verified agents to fund Exness, Deriv or JustMarkets, and learn from desks that actually deliver.
          </m.p>

          <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.7 }} className="mt-9 flex justify-center gap-3">
            <Magnetic><Button to="/signup" size="lg" icon={ArrowRight} className="group h-[52px] px-7 text-base">Create a free account<Shine /></Button></Magnetic>
            <Button to="/how-it-works" size="lg" variant="outline" icon={Play} className="h-[52px] px-7 text-base">See how it works</Button>
          </m.div>

          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.95 }} className="mt-10 flex justify-center gap-8 text-sm text-ink-2">
            <span className="flex items-center gap-2"><Users className="size-4 text-gold" /><NumberTicker value={48200} /> verified traders</span>
            <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-gold" />₦<NumberTicker value={4.2} format={(n) => n.toFixed(1)} />bn settled under escrow</span>
            <span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-gold" /><NumberTicker value={126} /> vetted payment agents</span>
          </m.div>
        </section>

        <Stagger className="relative mx-auto grid max-w-[1160px] grid-cols-3 gap-4 px-6">
          {features.map((f) => (
            <Item key={f.title}>
              <Spotlight className="card h-full p-6 transition-colors hover:border-line-strong" color={f.tone === 'green' ? '#24c78a1c' : f.tone === 'blue' ? '#4a8cff1c' : '#d5ad621f'}>
                <div className="flex items-center gap-3">
                  <IconBox icon={f.icon} tone={f.tone} size={40} />
                  <h3 className="font-display text-[19px] font-semibold">{f.title}</h3>
                </div>
                <Badge tone={f.btone} className="mt-5">{f.badge}</Badge>
                <p className="mt-4 text-sm leading-relaxed text-ink-2">{f.body}</p>
                <div className="my-5 h-px bg-line" />
                <ul className="space-y-2.5">
                  {f.points.map((p) => <li key={p} className="flex items-center gap-2.5 text-sm text-ink-2 num"><Check className={`size-4 ${f.check}`} />{p}</li>)}
                </ul>
              </Spotlight>
            </Item>
          ))}
        </Stagger>

        <div className="relative mx-auto mt-14 mb-14 max-w-[1160px] px-6">
          <Marquee className="rounded-[14px] border border-line bg-surface/60 py-3.5">
            {tickers.map((t) => (
              <span key={t} className="flex shrink-0 items-center gap-2 font-mono text-[13px] text-ink-2">
                <span className="size-1.5 rounded-full bg-gold" /> {t}
              </span>
            ))}
          </Marquee>
        </div>
      </main>
      <PrototypeFooter />
    </div>
  )
}

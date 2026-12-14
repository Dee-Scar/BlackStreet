import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, ArrowDownLeft, ArrowRight, ChevronDown, Wallet, Lock } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Button, IconBox, Panel, Radio, Row, Stepper, Verified } from '@/components/ui'
import { NumberTicker, Shine } from '@/components/fx'
import { cn, ngn } from '@/lib/utils'
import { loadDraft, saveDraft, effectiveRate, type OfferDraft } from './offerDraft'
import { usdtFmt } from './shared'

export const OFFER_STEPS = ['Type & asset', 'Pricing & limits', 'Review & publish']

export function OfferPreview({ d, live }: { d: OfferDraft; live?: boolean }) {
  const user = useApp((s) => s.user)
  return (
    <Panel title="Offer preview" sub={live ? 'Live preview' : 'How buyers will see it'}>
      {live ? (
        <>
          <Row label="Rate" value={`${ngn(effectiveRate(d))} / ${d.asset}`} valueClass="text-gold" />
          <Row label="Limits" value={`${ngn(d.min, 0)} – ${ngn(d.max, 0)}`} />
          <Row label="Available" value={`${usdtFmt(d.available)} ${d.asset}`} />
          <Row label="Methods" value={d.methods.join(', ') || '—'} />
          <Row label="Payment window" value={`${d.window} minutes`} />
          <Row label="Escrow" value="Automatic on order" />
        </>
      ) : (
        <>
          <p className="mb-4 text-[13px] text-ink-3">Complete the next step to see rate and limits in the preview.</p>
          <div className="rounded-[12px] border border-line bg-surface-2 p-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Avatar name={user.name} size={36} /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display font-semibold">{user.name}<Verified /></p><p className="text-[11px] text-ink-3">34 orders · 100% completion</p></div></div>
            <p className="mt-3 font-mono text-[11px] text-ink-3">{d.side === 'sell' ? 'Selling' : 'Buying'} {d.asset} · Rate — · Limits — · Methods —</p>
          </div>
        </>
      )}
    </Panel>
  )
}

function Picker({ label, value, sub, letter, options, onChange }: { label: string; value: string; sub: string; letter: string; options: { v: string; sub: string }[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">{label}</p>
      <button onClick={() => setOpen((v) => !v)} onBlur={() => setTimeout(() => setOpen(false), 150)} className="flex w-full items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4 py-3 text-left hover:border-line-strong">
        <span className="grid size-8 place-items-center rounded-full bg-gold-soft font-display text-sm font-bold text-gold">{letter}</span>
        <span className="flex-1"><span className="block font-display font-semibold">{value}</span><span className="text-xs text-ink-3">{sub}</span></span>
        <ChevronDown className={cn('size-4 text-ink-3 transition-transform', open && 'rotate-180')} />
      </button>
      {open && options.length > 1 && (
        <div className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-[12px] border border-line-strong bg-surface-2 shadow-xl">
          {options.map((o) => <button key={o.v} onMouseDown={() => onChange(o.v)} className={cn('flex w-full items-center justify-between px-4 py-2.5 text-left text-sm hover:bg-surface-3', o.v === value && 'text-gold')}><span>{o.v}</span><span className="text-xs text-ink-3">{o.sub}</span></button>)}
        </div>
      )}
    </div>
  )
}

export default function CreateOffer() {
  useTitle('Create a P2P offer', 'Step 1 of 3 · offer not yet published')
  const nav = useNavigate()
  const wallet = useApp((s) => s.wallet)
  const [d, setD] = useState(loadDraft)
  const up = (p: Partial<OfferDraft>) => setD((x) => ({ ...x, ...p }))
  const assets = { USDT: 'Tether · TRC-20', BTC: 'Bitcoin', ETH: 'Ethereum · ERC-20' } as const

  const Option = ({ side, icon, title, sub, meta }: { side: OfferDraft['side']; icon: typeof ArrowUpRight; title: string; sub: string; meta?: ReactNode }) => (
    <button onClick={() => up({ side })} className={cn('flex w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-all', d.side === side ? 'border-gold bg-gold/[0.08]' : 'border-line bg-surface-2 hover:border-line-strong')}>
      <IconBox icon={icon} solid={d.side === side} tone="neutral" size={38} />
      <span className="flex-1"><span className="block font-display text-[15px] font-semibold">{title}</span><span className="text-xs text-ink-3">{sub}</span></span>
      {meta && <span className="text-xs text-ink-3">{meta}</span>}
      <Radio on={d.side === side} />
    </button>
  )

  return (
    <div>
      <Stepper steps={OFFER_STEPS} current={0} />
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="What do you want to do?" bodyClass="space-y-3">
            <Option side="sell" icon={ArrowUpRight} title="Sell crypto for naira" sub="Buyers send you NGN. Your crypto is reserved by escrow." meta="Most common" />
            <Option side="buy" icon={ArrowDownLeft} title="Buy crypto with naira" sub="You send NGN. The seller's crypto is reserved for you." />
          </Panel>
          <Panel title="Asset & currency" bodyClass="grid grid-cols-2 gap-4">
            <Picker label={d.side === 'sell' ? 'You sell' : 'You buy'} value={d.asset} sub={assets[d.asset]} letter={d.asset[0]!} options={Object.entries(assets).map(([v, sub]) => ({ v, sub }))} onChange={(v) => up({ asset: v as OfferDraft['asset'] })} />
            <Picker label={d.side === 'sell' ? 'You receive' : 'You pay'} value="NGN" sub="Nigerian Naira" letter="N" options={[{ v: 'NGN', sub: 'Nigerian Naira' }]} onChange={() => {}} />
          </Panel>
          <Panel title="Escrow requirement" sub="Why you must hold the balance before publishing">
            <p className="text-sm leading-relaxed text-ink-2">{d.side === 'sell' ? `When a buyer opens an order against this offer, the matching amount of ${d.asset} is immediately moved from your available balance into reservation. You cannot withdraw or sell reserved funds until the order completes or is cancelled.` : 'When you open an order against a seller, their crypto is reserved before you pay. Your naira never leaves your control until you transfer it yourself.'}</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-line bg-surface-2 p-4"><p className="flex items-center gap-2 text-xs text-ink-2"><Wallet className="size-3.5 text-green" />Your available USDT</p><p className="mt-1.5 font-display text-[24px] font-bold text-green"><NumberTicker value={wallet.usdt} format={(n) => usdtFmt(n) + ' USDT'} /></p></div>
              <div className="rounded-[12px] border border-line bg-surface-2 p-4"><p className="flex items-center gap-2 text-xs text-ink-2"><Lock className="size-3.5 text-gold" />Currently reserved</p><p className="mt-1.5 font-display text-[24px] font-bold text-gold"><NumberTicker value={wallet.usdtReserved} format={(n) => usdtFmt(n) + ' USDT'} /></p></div>
            </div>
          </Panel>
        </div>
        <div className="space-y-5">
          <OfferPreview d={d} />
          <Button block size="lg" icon={ArrowRight} className="group" onClick={() => { saveDraft(d); nav('/p2p/offers/new/rates') }}>Continue to pricing<Shine /></Button>
          <Button block variant="ghost" onClick={() => nav('/p2p')}>Cancel</Button>
        </div>
      </div>
    </div>
  )
}

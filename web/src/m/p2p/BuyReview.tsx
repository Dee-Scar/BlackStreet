import { useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowDown, ChevronDown, Landmark, Loader2, Lock, ShieldCheck, Smartphone, Globe, Wallet, Check } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { MBottomAction, MHeader, MSheet } from '@/components/mobile'
import { offerById, sellerById } from '@/data/p2p'
import { cn, ngn, sleep } from '@/lib/utils'
import { usdtFmt } from '@/pages/p2p/shared'
import { MDetails, SlideToConfirm } from './shared'

const methodIcon: Record<string, typeof Landmark> = { 'Bank transfer': Landmark, 'Mobile money': Smartphone, Wise: Globe, Opay: Wallet }

export default function MBuyReview() {
  const { offerId = '' } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const banks = useApp((s) => s.bankAccounts)
  const createOrder = useApp((s) => s.createOrder)
  const reserveOrder = useApp((s) => s.reserveOrder)
  const off = offerById(offerId)
  const selling = off?.side === 'buy'
  useTitle('Review order')
  const amt = Number(sp.get('amt'))
  const [method, setMethod] = useState(sp.get('method') ?? off?.methods[0] ?? 'Bank transfer')
  const [pick, setPick] = useState(false)
  const [phase, setPhase] = useState<'idle' | 'reserving' | 'locked'>('idle')
  if (!off || !amt) return <Navigate to="/p2p" replace />
  const s = sellerById(off.sellerId)!
  const qty = Math.round((amt / off.rate) * 100) / 100
  const bank = banks[0]
  const sub = (mm: string) => mm === 'Bank transfer' ? `${user.name} · ••••${bank?.last4 ?? '4482'}` : mm === 'Mobile money' ? 'Opay ••••2290' : mm === 'Wise' ? 'Wise USD balance' : 'Linked wallet'
  const title = (mm: string) => mm === 'Bank transfer' ? `Bank transfer · ${bank?.bank ?? 'GTBank'}` : mm
  const MIcon = methodIcon[method] ?? Landmark

  const confirm = async () => {
    setPhase('reserving')
    const o = createOrder({ offerId: off.id, qty, method, role: selling ? 'seller' : 'buyer' })
    await sleep(1300)
    reserveOrder(o.id)
    setPhase('locked')
    await sleep(700)
    toast.success(selling ? 'Your USDT is reserved' : `${s.name}'s USDT is reserved`, { description: `Order ${o.id} is open.` })
    nav(selling ? `/p2p/sell/${o.id}` : `/p2p/orders/${o.id}`, { replace: true })
  }

  return (
    <div>
      <MHeader back title="Review order" />
      <div className="mt-2 text-center">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">{selling ? 'You sell' : 'You pay'}</p>
        <p className="mt-1.5 font-display text-[34px] leading-none font-bold tracking-[-0.02em] num">{selling ? `${usdtFmt(qty)} USDT` : ngn(amt)}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-green"><ArrowDown className="size-3.5" />{selling ? `${ngn(amt)} to your bank` : `${usdtFmt(qty)} USDT to your wallet`}</p>
      </div>

      <MDetails className="mt-5" rows={[
        [selling ? 'Buyer' : 'Merchant', s.name],
        ['Rate', `${ngn(off.rate)} / USDT`],
        ['Order limit window', `${off.window} minutes`],
        ['Network fee', `Paid by ${selling ? 'buyer' : 'merchant'}`, 'text-green'],
        ['BlackStreet fee', '₦0.00', 'text-green'],
      ]} />

      <p className="mt-5 mb-2 text-[13px] text-ink-2">{selling ? 'Receive with' : 'Pay with'}</p>
      <button type="button" onClick={() => off.methods.length > 1 && setPick(true)} className="flex w-full items-center gap-3 rounded-[14px] border border-gold/70 bg-gold/[0.05] px-3.5 py-3 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-gold"><MIcon className="size-[18px]" /></span>
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{title(method)}</span><span className="block truncate text-xs text-ink-3">{sub(method)}</span></span>
        {off.methods.length > 1 && <ChevronDown className="size-4 text-ink-3" />}
      </button>

      <div className="mt-4 flex gap-3 rounded-[14px] border border-gold/40 bg-gold/[0.07] p-3.5">
        <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-gold" />
        <div>
          <p className="text-sm font-semibold text-gold">Protected by escrow</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{selling
            ? `Your ${usdtFmt(qty)} USDT is reserved the moment you confirm. It only releases when you confirm the naira has landed.`
            : `The merchant's ${usdtFmt(qty)} USDT is reserved by our authorised financial partner the moment you confirm. Nothing releases until you're paid up.`}</p>
        </div>
      </div>

      <MBottomAction><SlideToConfirm label="Slide to open escrow order" onConfirm={confirm} /></MBottomAction>

      <MSheet open={pick} onClose={() => setPick(false)} title={selling ? 'Receive with' : 'Pay with'}>
        <div className="space-y-2">
          {off.methods.map((mm) => {
            const I = methodIcon[mm] ?? Landmark
            return (
              <button key={mm} type="button" onClick={() => { setMethod(mm); setPick(false) }} className={cn('flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left', method === mm ? 'border-gold/70 bg-gold/[0.05]' : 'border-line bg-surface-2')}>
                <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-gold"><I className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{title(mm)}</span><span className="block text-xs text-ink-3">{sub(mm)}</span></span>
                {method === mm && <Check className="size-4 text-gold" />}
              </button>
            )
          })}
        </div>
      </MSheet>

      <AnimatePresence>
        {phase !== 'idle' && (
          <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-bg/95 px-8 text-center backdrop-blur-md">
            <div className="relative grid size-28 place-items-center">
              <m.span className="absolute inset-0 rounded-full border-2 border-gold/30" animate={{ scale: [1, 1.3], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} />
              <span className={cn('grid size-24 place-items-center rounded-full border-2', phase === 'locked' ? 'border-green/60 bg-green/10 text-green' : 'border-gold/60 bg-gold/10 text-gold')}>
                {phase === 'locked' ? <Lock className="size-9" /> : <Loader2 className="size-9 animate-spin" />}
              </span>
            </div>
            <p className="mt-7 font-display text-[22px] font-bold">{phase === 'locked' ? 'Funds reserved' : 'Opening escrow…'}</p>
            <p className="mt-1.5 text-sm text-ink-2">{phase === 'locked' ? `${usdtFmt(qty)} USDT is locked for this order.` : 'Asking our custody partner to lock the funds.'}</p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

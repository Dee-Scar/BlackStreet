import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ScanLine, History, Eye, EyeOff, FlaskConical, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Repeat } from 'lucide-react'
import { toast } from 'sonner'
import { useApp } from '@/store/app'
import { useTitle } from '@/store/shell'
import { StatusBadge } from '@/components/ui'
import { HeroSketch, MHeader, MIconBtn, MQuickAction, MRow, MSwitch } from '@/components/mobile'
import { NumberTicker } from '@/components/fx'
import { assets, useCrypto, useLivePrices, NGN_PER_USD } from '@/data/markets'
import { txVisual } from '@/pages/wallet/shared'
import { LIVE } from '@/lib/env'
import { cn, fmtTime, ngn } from '@/lib/utils'

const Dots = ({ n = 6, c = 'bg-ink' }: { n?: number; c?: string }) => (
  <span className="inline-flex gap-1.5">{Array.from({ length: n }, (_, i) => <span key={i} className={cn('size-[7px] rounded-full', c)} />)}</span>
)

export default function MWallet() {
  const nav = useNavigate()
  const w = useApp((s) => s.wallet)
  const hide = useApp((s) => s.hideBalances)
  const toggleHide = useApp((s) => s.toggleHide)
  const txns = useApp((s) => s.txns)
  const holdings = useCrypto((s) => s.holdings)
  const { prices } = useLivePrices()
  const [tab, setTab] = useState<'assets' | 'activity'>('assets')
  useTitle('Wallet')

  const total = w.available + w.reserved + w.pending
  const coin = (sym: string) => assets.find((a) => a.sym === sym)!
  const rows = ([
    { sym: 'NGN', name: 'Nigerian Naira', sub: 'Primary wallet', main: ngn(w.available), second: 'Available', color: '#D5AD62', badge: '₦' },
    { sym: 'USDT', name: 'Tether', sub: 'TRC-20 · Available', main: w.usdt.toLocaleString(undefined, { minimumFractionDigits: 2 }), second: ngn(w.usdt * NGN_PER_USD, 0), color: coin('USDT').color, badge: 'USDT' },
    { sym: 'BTC', name: 'Bitcoin', sub: 'Spot holdings', main: (holdings.BTC ?? 0).toFixed(4), second: ngn((holdings.BTC ?? 0) * (prices.BTC ?? 0) * NGN_PER_USD, 0), color: coin('BTC').color, badge: 'BTC' },
    { sym: 'ETH', name: 'Ethereum', sub: 'Spot holdings', main: (holdings.ETH ?? 0).toFixed(3), second: ngn((holdings.ETH ?? 0) * (prices.ETH ?? 0) * NGN_PER_USD, 0), color: coin('ETH').color, badge: 'ETH' },
  ]).slice(0, LIVE ? 2 : 4)

  return (
    <div>
      <MHeader title="Wallet" right={<>
        <MIconBtn icon={ScanLine} label="Scan to pay" onClick={() => toast('Scan to pay', { description: LIVE ? 'QR payments are coming soon.' : 'Point your camera at a BlackStreet QR code (simulated).' })} />
        <MIconBtn icon={History} label="History" onClick={() => nav('/wallet/history')} />
      </>} />

      <m.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative isolate overflow-hidden rounded-[22px] border border-gold/35 bg-[image:var(--hero-card)] p-[18px] shadow-[0_20px_50px_-24px_#d5ad6255]">
        <HeroSketch />
        <div className="flex items-center gap-2">
          <span className="text-[13px] text-ink-3">Total balance</span>
          {!LIVE && <span className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-0.5 text-[11px] text-ink-3"><FlaskConical className="size-3" />Simulated funds</span>}
          <button type="button" onClick={toggleHide} className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-ink/5 px-3 py-1 text-xs text-ink-2">
            {hide ? <><EyeOff className="size-3.5" />Show</> : <><Eye className="size-3.5" />Hide</>}
          </button>
        </div>
        <div className="mt-4 h-[46px]">
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={String(hide)} initial={{ opacity: 0, filter: 'blur(6px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(6px)' }} transition={{ duration: 0.25 }}
              className="flex items-baseline gap-1.5 font-display font-bold">
              {hide ? <span className="pt-3"><Dots n={8} c="bg-ink size-[13px]" /></span> : (
                <>
                  <span className="text-[26px] text-ink-3">₦</span>
                  <NumberTicker value={Math.floor(Math.round(total * 100) / 100)} className="text-[38px] leading-none tracking-[-0.02em]" />
                  <span className="text-[20px] text-ink-3">.{String(Math.round(total * 100) % 100).padStart(2, '0')}</span>
                </>
              )}
            </m.div>
          </AnimatePresence>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            { l: 'Available', v: w.available, c: 'text-green', d: 'bg-green' },
            { l: 'Reserved', v: w.reserved, c: 'text-gold', d: 'bg-gold' },
            { l: 'Pending', v: w.pending, c: 'text-amber', d: 'bg-amber' },
          ].map((b) => (
            <div key={b.l} className="rounded-[12px] bg-ink/[0.04] p-2.5">
              <p className="text-[11px] text-ink-3">{b.l}</p>
              <p className={cn('mt-1 break-all font-display text-[13px] font-bold num', b.c)}>{hide ? <Dots c={b.d} /> : ngn(b.v, 0)}</p>
            </div>
          ))}
        </div>
      </m.section>

      <div className="mt-5 grid grid-cols-4">
        <MQuickAction icon={ArrowDownToLine} label="Deposit" onClick={() => nav('/wallet/deposit')} />
        <MQuickAction icon={ArrowUpFromLine} label="Withdraw" onClick={() => nav('/wallet/withdraw')} />
        <MQuickAction icon={ArrowLeftRight} label="Transfer" onClick={() => nav('/wallet/transfer')} />
        <MQuickAction icon={Repeat} label="Convert" onClick={() => nav('/crypto')} />
      </div>

      <div className="mt-5"><MSwitch value={tab} onChange={setTab} options={[{ value: 'assets', label: 'Assets' }, { value: 'activity', label: 'Activity' }]} /></div>

      <div className="mt-3 space-y-2.5">
        {tab === 'assets' ? rows.map((r) => (
          <button key={r.sym} type="button" onClick={() => nav(r.sym === 'NGN' ? '/wallet/history' : r.sym === 'USDT' ? (LIVE ? '/crypto/USDT' : '/p2p') : `/crypto/${r.sym}`)}
            className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left active:bg-surface-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-3 text-[10px] font-bold" style={{ color: r.color }}>{r.badge}</span>
            <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{r.name}</span><span className="block truncate text-xs text-ink-3">{r.sub}</span></span>
            <span className="text-right">
              <span className="block font-display text-[15px] font-bold num">{hide ? <Dots /> : r.main}</span>
              <span className="block text-xs text-ink-3 num">{hide ? '••••' : r.second}</span>
            </span>
          </button>
        )) : [...txns].sort((a, b) => b.at - a.at).slice(0, 8).map((t) => {
          const v = txVisual(t)
          return (
            <MRow key={t.id} icon={v.icon} title={t.title} sub={fmtTime(t.at)} onClick={() => nav(`/wallet/history/${t.id}`)}
              right={<>
                <span className={cn('block font-display text-[15px] font-bold num', t.amount > 0 ? 'text-green' : 'text-ink')}>{hide ? '₦ ••••' : `${t.amount > 0 ? '+' : '−'}${ngn(Math.abs(t.amount), 0)}`}</span>
                <StatusBadge status={t.status} className="mt-1 px-2 py-[2px] text-[10.5px] [&_svg]:size-3" />
              </>} />
          )
        })}
      </div>
    </div>
  )
}

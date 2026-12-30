import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { FlaskConical, Info, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { useServices, billTitle, BILL_FEE, type BillCat, type Beneficiary } from '@/store/services'
import { StatusBadge } from '@/components/ui'
import { NumberTicker } from '@/components/fx'
import { cn, fmtDate, fmtTime, ngn } from '@/lib/utils'
import type { TxStatus } from '@/store/app'
import { CATS, catIcon } from '@/m/bills/Hub'
import { LIVE } from '@/lib/env'

const SUB: Record<BillCat, string> = {
  airtime: 'MTN · Airtel · Glo · 9mobile', data: 'Bundles from ₦100', electricity: '6 discos · prepaid & postpaid', cable: 'DSTV · GOtv · Startimes',
  internet: 'Spectranet · Smile · ipNX', betting: 'Top up any betting wallet', education: 'WAEC · JAMB · NECO', water: 'State water boards',
}
const D = 86_400_000
/** Older payments made before this browser kept receipts — so the table is never empty. */
const PAST: { cat: BillCat; biller: string; account: string; at: number; amount: number; status: TxStatus }[] = [
  { cat: 'electricity', biller: 'Ikeja Electric', account: '4512 8899 01', at: Date.now() - 12 * D, amount: 18052.5, status: 'completed' },
  { cat: 'cable', biller: 'DSTV Compact', account: '7023 4418 92', at: Date.now() - 24 * D, amount: 19000, status: 'completed' },
  { cat: 'airtime', biller: 'MTN Airtime', account: '0803 412 8890', at: Date.now() - 27 * D, amount: 2000, status: 'completed' },
  { cat: 'betting', biller: 'Bet9ja', account: 'bk_adaeze', at: Date.now() - 31 * D, amount: 5000, status: 'refunded' },
]

/** 14.1 — Bills · Hub (desktop) */
export default function BillsHubDesktop() {
  const nav = useNavigate()
  const wallet = useApp((s) => s.wallet)
  const { beneficiaries, receipts, removeBeneficiary, setDraft } = useServices()
  useTitle('Pay bills', 'Airtime, data, power, TV and more — paid from your BlackStreet wallet')
  const rows = [
    ...receipts.map((r) => ({ id: r.id, cat: r.cat, biller: billTitle(r), account: r.account, at: r.at, amount: r.amount + r.fee, status: (r.status ?? 'completed') as TxStatus })),
    ...(LIVE ? [] : PAST.map((p, i) => ({ ...p, id: `past-${i}` }))),
  ].slice(0, 8)
  const payAgain = (b: Beneficiary) => {
    if (b.cat === 'electricity') return nav(`/bills/electricity?meter=${encodeURIComponent(b.account)}&amt=${b.amount}&disco=${encodeURIComponent(b.provider)}`)
    setDraft({ cat: b.cat, provider: b.provider, plan: b.plan, account: b.account, amount: b.amount, fee: BILL_FEE(b.cat, b.amount) })
    nav('/bills/review')
  }

  return (
    <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
      <div className="min-w-0">
        <h2 className="font-display text-[24px] font-bold">What are you paying today?</h2>
        <p className="mt-1 text-sm text-ink-3">Pick a category, confirm the account, and pay from your naira wallet. {LIVE ? 'Payments go straight to the biller.' : 'Every payment is simulated in this prototype.'}</p>
        <div className="mt-5 grid grid-cols-4 gap-3">
          {CATS.map((c, i) => (
            <m.button key={c.id} type="button" onClick={() => nav(c.to)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className="card group p-5 text-left transition-colors hover:border-gold/50">
              <span className={cn('grid size-10 place-items-center rounded-[10px]', c.tone)}><c.icon className="size-5" /></span>
              <p className="mt-5 font-display text-[16px] font-semibold">{c.label}</p>
              <p className="mt-1 truncate text-xs text-ink-3">{SUB[c.id]}</p>
            </m.button>
          ))}
        </div>

        <div className="mt-8 mb-3 flex items-end justify-between"><h3 className="font-display text-[18px] font-semibold">Recent payments</h3><button type="button" onClick={() => nav('/wallet/history')} className="text-[13px] font-semibold text-gold hover:underline">View all</button></div>
        <section className="card overflow-hidden">
          <div className="grid grid-cols-[minmax(0,2fr)_1.2fr_1fr_1fr_130px] gap-4 border-b border-line px-5 py-3 text-[11px] font-semibold tracking-[0.12em] text-ink-3"><span>BILLER</span><span>ACCOUNT</span><span>DATE</span><span>AMOUNT</span><span>STATUS</span></div>
          {rows.map((r) => {
            const I = catIcon(r.cat)
            const own = !r.id.startsWith('past-')
            return (
              <button key={r.id} type="button" disabled={!own} onClick={() => nav(`/bills/receipt/${r.id}`)} className="grid w-full grid-cols-[minmax(0,2fr)_1.2fr_1fr_1fr_130px] items-center gap-4 border-b border-line px-5 py-3.5 text-left text-sm last:border-0 enabled:hover:bg-surface-2/60">
                <span className="flex min-w-0 items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-surface-3 text-gold"><I className="size-4" /></span><span className="truncate font-medium">{r.biller}</span></span>
                <span className="truncate font-mono text-ink-2">{r.account}</span>
                <span className="text-ink-2">{fmtDate(r.at)}, {fmtTime(r.at)}</span>
                <span className="font-semibold num">{ngn(r.amount)}</span>
                <span><StatusBadge status={r.status} label={r.status === 'refunded' ? 'Refunded' : undefined} /></span>
              </button>
            )
          })}
        </section>
      </div>

      <div className="space-y-4">
        <section className="card relative overflow-hidden bg-[image:var(--hero-card)] p-5">
          <div className="flex items-center justify-between"><p className="text-[11px] font-semibold tracking-[0.14em] text-ink-3">PAYING FROM</p>{!LIVE && <span className="flex items-center gap-1 rounded-full bg-ink/5 px-2.5 py-0.5 text-[11px] text-ink-3"><FlaskConical className="size-3" />Simulated</span>}</div>
          <p className="mt-3 text-sm font-medium">NGN wallet</p>
          <p className="mt-1 font-display text-[30px] font-bold num">₦<NumberTicker value={Math.floor(wallet.available)} />.{String(Math.round(wallet.available * 100) % 100).padStart(2, '0')}</p>
          <p className="mt-1 text-xs text-ink-3">Available · {ngn(wallet.reserved, 0)} reserved</p>
        </section>
        <section className="card px-5 pt-4 pb-1">
          <h3 className="border-b border-line pb-3 font-display text-[16px] font-semibold">Saved beneficiaries</h3>
          {beneficiaries.length === 0 && <p className="py-5 text-center text-sm text-ink-3">Save a biller from any receipt to pay again in one click.</p>}
          {beneficiaries.map((b, i) => {
            const I = catIcon(b.cat)
            return (
              <div key={b.id} className={cn('group flex items-center gap-3 py-3', i > 0 && 'border-t border-line')}>
                <span className="grid size-9 place-items-center rounded-[9px] bg-surface-3 text-gold"><I className="size-4" /></span>
                <button type="button" onClick={() => payAgain(b)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-semibold">{b.cat === 'cable' && b.plan ? b.plan : b.provider}</span>
                  <span className="block truncate font-mono text-xs text-ink-3">{b.account}</span>
                </button>
                <button type="button" onClick={() => payAgain(b)} className="text-right"><span className="block font-semibold text-gold num">{ngn(b.amount, 0)}</span><span className="block text-[11px] text-ink-3 group-hover:text-gold">Pay again</span></button>
                <button type="button" aria-label={`Remove ${b.label}`} onClick={() => { removeBeneficiary(b.id); toast('Beneficiary removed') }} className="grid size-8 place-items-center rounded-md text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red/10 hover:text-red"><Trash2 className="size-4" /></button>
              </div>
            )
          })}
        </section>
        <div className="flex gap-3 rounded-[14px] border border-blue/30 bg-blue/[0.07] p-4">
          <Info className="mt-0.5 size-4 shrink-0 text-blue" />
          <div><p className="font-display text-[14px] font-semibold text-blue">{LIVE ? 'Bill payments are coming soon' : 'Prototype environment'}</p><p className="mt-1 text-[13px] leading-relaxed text-blue/85">{LIVE ? 'Airtime, data, electricity and TV payments open once our licensed payment partner is connected.' : 'Billers, tokens and balances are simulated. No real payment is sent to any provider.'}</p></div>
        </div>
      </div>
    </div>
  )
}

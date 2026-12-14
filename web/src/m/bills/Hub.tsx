import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { toast } from 'sonner'
import { Smartphone, Wifi, Zap, Tv, Globe, Dices, GraduationCap, Droplet, Search, History, Trash2, Receipt, SearchX } from 'lucide-react'
import { MHeader, MIconBtn, MSection, MSheet } from '@/components/mobile'
import { useTitle } from '@/store/shell'
import { useServices, billTitle, BILL_FEE, TARIFF, type BillCat, type Beneficiary } from '@/store/services'
import { cn, fmtDate, ngn } from '@/lib/utils'
import { WalletStrip } from './shared'

export const CATS: { id: BillCat; label: string; icon: typeof Zap; tone: string; to: string }[] = [
  { id: 'airtime', label: 'Airtime', icon: Smartphone, tone: 'text-gold bg-gold/12', to: '/bills/airtime' },
  { id: 'data', label: 'Data', icon: Wifi, tone: 'text-blue bg-blue/12', to: '/bills/airtime?tab=data' },
  { id: 'electricity', label: 'Electricity', icon: Zap, tone: 'text-amber bg-amber/12', to: '/bills/electricity' },
  { id: 'cable', label: 'Cable TV', icon: Tv, tone: 'text-green bg-green/12', to: '/bills/cable' },
  { id: 'internet', label: 'Internet', icon: Globe, tone: 'text-blue bg-blue/12', to: '/bills/other/internet' },
  { id: 'betting', label: 'Betting', icon: Dices, tone: 'text-red bg-red/12', to: '/bills/other/betting' },
  { id: 'education', label: 'Education', icon: GraduationCap, tone: 'text-gold bg-gold/12', to: '/bills/other/education' },
  { id: 'water', label: 'Water', icon: Droplet, tone: 'text-blue bg-blue/12', to: '/bills/other/water' },
]
export const catIcon = (c: BillCat) => CATS.find((x) => x.id === c)?.icon ?? Receipt

/** M41.1 — Pay bills hub */
export default function BillsHub() {
  useTitle('Pay bills')
  const nav = useNavigate()
  const { beneficiaries, receipts, removeBeneficiary, setDraft } = useServices()
  const [q, setQ] = useState('')
  const [manage, setManage] = useState(false)
  const [hist, setHist] = useState(false)
  const s = q.trim().toLowerCase()
  const cats = CATS.filter((c) => !s || c.label.toLowerCase().includes(s))
  const bens = beneficiaries.filter((b) => !s || `${b.label} ${b.provider}`.toLowerCase().includes(s))

  const payAgain = (b: Beneficiary) => {
    const units = b.cat === 'electricity' ? `${(b.amount / TARIFF).toFixed(1)} kWh` : undefined
    setDraft({ cat: b.cat, provider: b.provider, plan: b.plan, account: b.account, holder: undefined, amount: b.amount, fee: BILL_FEE(b.cat, b.amount), units })
    nav('/bills/review')
  }

  return (
    <div>
      <MHeader title="Pay bills" right={<MIconBtn icon={History} label="Bill history" onClick={() => setHist(true)} />} />
      <WalletStrip />
      <label className="mt-3 flex h-12 items-center gap-3 rounded-full border border-line-strong bg-surface px-4">
        <Search className="size-[18px] text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search billers and beneficiaries" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>

      <p className="mt-5 mb-2.5 text-[11px] font-semibold tracking-[0.14em] text-ink-3">CATEGORIES</p>
      {cats.length ? (
        <div className="grid grid-cols-4 gap-2.5">
          {cats.map((c, i) => (
            <m.button key={c.id} type="button" onClick={() => nav(c.to)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileTap={{ scale: 0.95 }}
              className="flex flex-col items-center gap-2.5 rounded-[14px] border border-line bg-surface py-3.5 text-[12.5px] font-medium">
              <span className={cn('grid size-9 place-items-center rounded-[10px]', c.tone)}><c.icon className="size-[18px]" /></span>{c.label}
            </m.button>
          ))}
        </div>
      ) : <p className="flex items-center gap-2 py-4 text-sm text-ink-3"><SearchX className="size-4" />No biller matches “{q}”.</p>}

      <MSection title="Saved beneficiaries" action={bens.length ? (manage ? 'Done' : 'Manage') : undefined} onAction={() => setManage(!manage)}>
        {bens.length ? (
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {bens.map((b) => {
                const I = catIcon(b.cat)
                return (
                  <m.div key={b.id} layout exit={{ opacity: 0, x: -30 }} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-3 text-gold"><I className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{b.label}</span><span className="block truncate text-xs text-ink-3">{b.note}</span></span>
                    {manage ? (
                      <button type="button" aria-label={`Remove ${b.label}`} onClick={() => { removeBeneficiary(b.id); toast('Beneficiary removed') }} className="grid size-9 place-items-center rounded-full bg-red/10 text-red"><Trash2 className="size-4" /></button>
                    ) : (
                      <button type="button" onClick={() => payAgain(b)} className="text-right">
                        <span className="block font-display text-[15px] font-bold num">{ngn(b.amount, 0)}</span>
                        <span className="block text-xs font-semibold text-gold">Pay again</span>
                      </button>
                    )}
                  </m.div>
                )
              })}
            </AnimatePresence>
          </div>
        ) : <p className="rounded-[14px] border border-dashed border-line-strong p-4 text-center text-[13px] text-ink-3">No saved beneficiaries yet. Save one from any receipt.</p>}
      </MSection>

      <MSheet open={hist} onClose={() => setHist(false)} title="Bill history">
        {receipts.length ? (
          <div className="max-h-[55vh] space-y-2 overflow-y-auto">
            {receipts.map((r) => {
              const I = catIcon(r.cat)
              return (
                <button key={r.id} type="button" onClick={() => { setHist(false); nav(`/bills/receipt/${r.id}`) }} className="flex w-full items-center gap-3 rounded-[12px] border border-line p-3 text-left">
                  <span className="grid size-9 place-items-center rounded-[10px] bg-surface-3 text-gold"><I className="size-4" /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{billTitle(r)}</span><span className="block text-xs text-ink-3">{fmtDate(r.at)} · {r.id}</span></span>
                  <span className="font-display text-[14px] font-bold num">−{ngn(r.amount + r.fee)}</span>
                </button>
              )
            })}
          </div>
        ) : <p className="py-6 text-center text-sm text-ink-3">No bills paid yet. Your receipts will show up here.</p>}
      </MSheet>
    </div>
  )
}

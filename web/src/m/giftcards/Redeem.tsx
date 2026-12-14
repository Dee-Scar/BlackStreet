import { useState } from 'react'
import { m } from 'motion/react'
import { toast } from 'sonner'
import { ArrowRight, ClipboardPaste, Hash, Loader2, Ticket, TriangleAlert } from 'lucide-react'
import { MBottomAction, MHeader } from '@/components/mobile'
import { mBtn } from '@/m/p2p/shared'
import { useTitle } from '@/store/shell'
import { useServices, VALID_VOUCHER } from '@/store/services'
import { fmtDate, ngn, sleep } from '@/lib/utils'
import { BField, NameMatch } from '@/m/bills/shared'

/** Voucher value is derived from the code so the same code always shows the same amount. */
const valueOf = (code: string) => [5000, 10000, 25000, 50000][[...code].reduce((a, c) => a + c.charCodeAt(0), 0) % 4]!
const fmtCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17).replace(/^(.{0,4})(.{0,4})(.{0,5})(.{0,4}).*/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join('-'))

/** M42.5 — Redeem a code */
export default function GiftRedeem() {
  useTitle('Redeem a code')
  const { redemptions, redeem } = useServices()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const valid = VALID_VOUCHER.test(code)
  const used = redemptions.some((r) => r.code === code)
  const amount = valid ? valueOf(code) : 0

  const paste = async () => {
    try { setCode(fmtCode(await navigator.clipboard.readText())) } catch { toast('Clipboard not available', { description: 'Type or paste the code into the field.' }) }
  }
  const go = async () => {
    if (!valid) return toast.error('That code doesn’t look right', { description: 'BlackStreet vouchers look like BSTR-XXXX-XXXXX-XXXX.' })
    if (used) return toast.error('This voucher was already redeemed')
    setBusy(true)
    await sleep(900)
    redeem(code, amount)
    toast.success(`${ngn(amount, 0)} added to your wallet`, { description: 'Voucher redeemed.' })
    setBusy(false)
    setCode('')
  }

  return (
    <div>
      <MHeader title="Redeem a code" back="/giftcards" />
      <span className="grid size-14 place-items-center rounded-[14px] bg-gold/12 text-gold"><Ticket className="size-6" /></span>
      <h2 className="mt-4 font-display text-[24px] font-extrabold tracking-[-0.02em]">Redeem into your wallet</h2>
      <p className="mt-1 text-[14px] text-ink-3">Paste a BlackStreet voucher or a supported gift card code.</p>

      <BField className="mt-5" label="Code" icon={Hash} placeholder="BSTR-XXXX-XXXXX-XXXX" autoCapitalize="characters" value={code} onChange={(e) => setCode(fmtCode(e.target.value))} active={valid}
        right={<button type="button" aria-label="Paste code" onClick={paste} className="text-ink-3"><ClipboardPaste className="size-[18px]" /></button>} />
      {valid && !used && <NameMatch name="BlackStreet voucher · valid" sub={`Credits ${ngn(amount, 0)} to your NGN wallet`} />}
      {used && <p className="mt-3 flex items-center gap-2 rounded-[14px] border border-red/30 bg-red/10 px-3.5 py-3 text-[13px] font-semibold text-red"><TriangleAlert className="size-4" />Already redeemed</p>}
      {!code && <p className="mt-2 text-xs text-ink-3">Prototype: try BSTR-4K92-7PLM2-2240</p>}

      <p className="mt-6 mb-2.5 text-[11px] font-semibold tracking-[0.14em] text-ink-3">RECENTLY REDEEMED</p>
      <div className="space-y-2.5">
        {redemptions.slice(0, 5).map((r, i) => (
          <m.div key={r.code + r.at} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5">
            <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-gold"><Ticket className="size-[18px]" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate font-mono text-[14px] font-semibold">{r.code.slice(0, 9)}…{r.code.slice(-4)}</span><span className="block text-xs text-ink-3">{fmtDate(r.at)}</span></span>
            <span className="text-right"><span className="block font-display text-[15px] font-bold text-green num">+{ngn(r.amount, 0)}</span><span className="block text-xs text-ink-3">Credited</span></span>
          </m.div>
        ))}
      </div>

      <MBottomAction>
        <button type="button" onClick={go} disabled={busy || !code} className={mBtn.gold}>{busy ? <Loader2 className="size-5 animate-spin" /> : <ArrowRight className="size-[18px]" />}{valid && !used ? `Redeem ${ngn(amount, 0)}` : 'Redeem'}</button>
      </MBottomAction>
    </div>
  )
}

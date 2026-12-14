import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Banknote, Hash, User, Paperclip, Send, HelpCircle, ArrowRight, Pencil, X, CircleCheck, UserX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Button, Checkbox, Empty, Field, Panel, Row, Select, Stepper, Textarea, Verified } from '@/components/ui'
import { Shine } from '@/components/fx'
import { SuccessDialog } from '@/components/SuccessDialog'
import { agentById, USD_RATE } from '@/data/agents'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'

const STEPS = ['Service', 'Details', 'Review', 'Submitted']

export default function FundWallet() {
  const { id = '', serviceId = '' } = useParams()
  const nav = useNavigate()
  const a = agentById(id)
  const s = a?.services.find((x) => x.id === serviceId)
  const user = useApp((st) => st.user)
  const create = useApp((st) => st.createAgentRequest)
  const variants = s ? (s.platform === 'Exness' || s.platform === 'XM' || s.platform === 'OctaFX' ? [`${s.platform} — MT5`, `${s.platform} — MT4`] : [s.platform]) : ['']
  const [amount, setAmount] = useState('1,612,500.00')
  const [platform, setPlatform] = useState(variants[0]!)
  const [account, setAccount] = useState('')
  const [name, setName] = useState(user.name)
  const [notes, setNotes] = useState('')
  const [shot, setShot] = useState<string | null>(null)
  const [ack, setAck] = useState(false)
  const [step, setStep] = useState(1)
  const [busy, setBusy] = useState(false)
  const [doneId, setDoneId] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  useTitle(s?.name.includes('withdrawal') ? 'Withdraw from trading wallet' : 'Fund trading wallet', s && a ? `${s.name} · ${a.name}` : '')
  if (!a || !s) return <div className="card"><Empty icon={UserX} title="Service not available" action={<Button to="/agents">Browse agents</Button>} /></div>

  const amt = parseAmount(amount)
  const fee = Math.round(amt * s.fee) / 100
  const usd = amt > 0 ? (amt - fee) / USD_RATE : 0
  const total = amt + fee
  const amtErr = !amt ? 'Enter an amount' : amt < s.min ? `Minimum is ${ngn(s.min, 0)}` : amt > s.max ? `Maximum is ${ngn(s.max, 0)}` : ''
  const accErr = account && !/^\d{6,12}$/.test(account) ? 'Account numbers are 6–12 digits' : ''
  const valid = !amtErr && /^\d{6,12}$/.test(account) && name.trim().length > 2 && ack
  const plat = platform.split(' — ')[0]

  const submit = async () => {
    setBusy(true); await sleep(1200)
    const r = create({ agentId: a.id, serviceId: s.id, platform, account, accountName: name, notes, ngn: amt, fee, rate: USD_RATE })
    setBusy(false); setStep(3); setDoneId(r.id)
  }

  const feeCard = (
    <Panel title="Fee breakdown" action={<HelpCircle className="size-4 text-ink-3" />}>
      <Row label="You send" value={ngn(amt)} /><Row label={`Agent fee (${s.fee}%)`} value={ngn(fee)} /><Row label="Agreed rate" value={`${ngn(USD_RATE)} / $1`} />
      <Row label={`Est. credited to ${plat}`} value={`$${usd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} />
      <div className="mt-3 flex items-center justify-between border-t border-line pt-4"><span className="font-display font-semibold">Estimated total</span><m.span key={total} initial={{ opacity: 0.4, y: -3 }} animate={{ opacity: 1, y: 0 }} className="font-display text-[24px] font-bold text-gold num">{ngn(total)}</m.span></div>
      <p className="mt-2 text-[11px] leading-relaxed text-ink-3">Estimate only. The agent confirms the final amount in chat before you pay them directly. BlackStreet does not collect, hold or settle these funds.</p>
    </Panel>
  )

  return (
    <div>
      <Stepper steps={STEPS} current={step} />
      <AnimatePresence mode="wait">
        <m.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.3 }} className="split grid grid-cols-[minmax(0,1fr)_390px] gap-6">
          {step === 1 ? (
            <Panel title="Funding details" bodyClass="space-y-5">
              <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-4">
                <Field label="Amount you send" icon={Banknote} value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} inputMode="decimal" error={amt ? amtErr : false} hint={`Limits for this service: ${ngn(s.min, 0)} – ${ngn(s.max, 0)}`} />
                <div><p className="mb-2 text-[13px] font-medium">Trading platform</p><Select value={platform} onChange={setPlatform} options={variants} /></div>
              </div>
              <Field label={`Your ${plat} account number`} icon={Hash} value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" placeholder="e.g. 40829117" valid={/^\d{6,12}$/.test(account)} error={accErr} hint="Double-check this. A deposit sent to the wrong account number cannot be reversed." />
              <Field label="Account name on the platform" icon={User} value={name} onChange={(e) => setName(e.target.value)} hint="Must match your BlackStreet verified name." valid={name.trim() === user.name} />
              <Textarea label="Notes for the agent" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Please fund before the London session opens." rows={3} />
              <div className="flex items-center gap-3">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden onChange={(e) => setShot(e.target.files?.[0]?.name ?? null)} />
                <Button variant="outline" icon={Paperclip} onClick={() => fileRef.current?.click()}>{shot ? 'Replace screenshot' : 'Attach account screenshot'}</Button>
                {shot ? <span className="flex items-center gap-2 rounded-[8px] bg-surface-3 px-3 py-1.5 text-xs"><CircleCheck className="size-3.5 text-green" />{shot}<button onClick={() => setShot(null)}><X className="size-3 text-ink-3" /></button></span> : <span className="text-xs text-ink-3">PNG or JPG up to 10 MB</span>}
              </div>
            </Panel>
          ) : (
            <div className="space-y-5">
              <Panel title="Review your request" sub="The agent sees exactly this" action={<button onClick={() => setStep(1)} className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Pencil className="size-3.5" />Edit</button>}>
                <Row label="Agent" value={a.name} /><Row label="Service" value={s.name} /><Row label="Platform" value={platform} /><Row label="Account number" value={<span className="font-mono">{account}</span>} />
                <Row label="Account name" value={name} /><Row label="Amount you send" value={ngn(amt)} /><Row label="Screenshot" value={shot ?? 'None'} valueClass={shot ? '' : 'text-ink-3'} />
                {notes && <div className="mt-3 rounded-[10px] bg-surface-2 p-3.5 text-[13px] text-ink-2">“{notes}”</div>}
              </Panel>
              <Panel title="What happens next">
                <ol className="space-y-3.5">
                  {[`${a.name.split(' ')[0]} reviews and accepts or declines within ~${a.response} minutes.`, `You agree the final amount with ${a.name.split(' ')[0]} in the BlackStreet chat.`, `You pay ${a.name.split(' ')[0]} directly and they fund your ${plat} account.`, 'Both parties confirm and a reference is stored in your activity log.'].map((t, i) => (
                    <li key={i} className="flex gap-3 text-[13px] text-ink-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold-soft text-[10px] font-bold text-gold">{i + 1}</span>{t}</li>
                  ))}
                </ol>
              </Panel>
            </div>
          )}

          <div className="space-y-5">
            <div className="card flex items-center gap-3 p-4"><Avatar name={a.name} size={42} online={a.online} /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display font-semibold">{a.name}<Verified /></p><p className="text-xs text-ink-3">{s.name} · ~{a.response} min</p></div></div>
            {feeCard}
            {step === 1 ? (
              <>
                <Checkbox checked={ack} onChange={setAck}>I understand this request creates an introduction only, and that I settle directly with the agent.</Checkbox>
                <Button block size="lg" iconRight={ArrowRight} disabled={!valid} className="group" onClick={() => setStep(2)}>Review request<Shine /></Button>
                <Button block variant="ghost" onClick={() => nav(`/agents/${a.id}`)}>Cancel</Button>
              </>
            ) : (
              <>
                <Button block size="lg" icon={Send} loading={busy} className="group" onClick={submit}>Submit request<Shine /></Button>
                <Button block variant="ghost" onClick={() => setStep(1)} disabled={busy}>Back to details</Button>
              </>
            )}
            {step === 1 && (
              <div className={cn('card p-5')}>
                <p className="font-display text-sm font-semibold">What happens next</p>
                <ol className="mt-3 space-y-3">{[`${a.name.split(' ')[0]} reviews and accepts within ~${a.response} minutes.`, 'You agree the final amount in the BlackStreet chat.', `You pay directly and they fund your ${plat} account.`, 'Both parties confirm; a reference is stored.'].map((t, i) => <li key={i} className="flex gap-3 text-[13px] text-ink-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold-soft text-[10px] font-bold text-gold">{i + 1}</span>{t}</li>)}</ol>
              </div>
            )}
          </div>
        </m.div>
      </AnimatePresence>
      <SuccessDialog open={!!doneId} onClose={() => nav(`/agents/requests/${doneId}`)} title="Request sent"
        actions={<><Button block onClick={() => nav(`/agents/requests/${doneId}`)}>Track request</Button><Button block variant="ghost" onClick={() => nav('/agents')}>Done</Button></>}>
        {a.name} has been notified and usually responds within {a.response} minutes. Reference <span className="font-mono text-ink">{doneId}</span>.
      </SuccessDialog>
    </div>
  )
}

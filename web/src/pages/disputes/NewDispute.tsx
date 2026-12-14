import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowRight, TriangleAlert, Scale, CloudUpload, FileImage, FileText, CheckCircle2, Loader2, X, XCircle, ShieldCheck, Pencil, Eye, Gavel, Clock, Flag, Lock, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { BackLink, Badge, Button, Checkbox, Empty, Notice, Panel, Radio, Stepper, Timeline } from '@/components/ui'
import { Shine } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { cn, fmtDate, fmtTime, sleep } from '@/lib/utils'
import { buyerReasons, CaseFacts, DSP_STEPS, OrderStrip, ReasonCard, sellerReasons } from './shared'

type F = { id: string; name: string; size: number; progress: number; url?: string; type: string }
const kb = (n: number) => (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.round(n / 1000)} KB`)

export default function NewDispute() {
  const { orderId = '' } = useParams()
  const nav = useNavigate()
  const o = useApp((s) => s.orders.find((x) => x.id === orderId))
  const openDispute = useApp((s) => s.openDispute)
  const [step, setStep] = useState(0)
  const [reason, setReason] = useState(0)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<F[]>([])
  const [drag, setDrag] = useState(false)
  const [decl, setDecl] = useState([false, false])
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  useTitle('Open a dispute', `Step ${step + 1} of 4 · ${orderId}`)
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [step])

  // fake upload progress
  useEffect(() => {
    if (!files.some((f) => f.progress < 100)) return
    const t = setInterval(() => setFiles((fs) => fs.map((f) => (f.progress < 100 ? { ...f, progress: Math.min(100, f.progress + 9 + Math.random() * 14) } : f))), 180)
    return () => clearInterval(t)
  }, [files])

  if (!o) return <div className="card"><Empty icon={SearchX} title="Order not found" action={<Button to="/p2p/orders">My orders</Button>} /></div>
  if (o.status === 'disputed' && o.disputeId) return <div className="card"><Empty icon={Scale} title="This order already has an open dispute" action={<Button onClick={() => nav(`/disputes/${o.disputeId}`)}>View dispute</Button>} /></div>
  const p = sellerById(o.sellerId)!
  const reasons = o.role === 'buyer' ? buyerReasons : sellerReasons
  const r = reasons[reason]!
  const cp = o.role === 'buyer' ? 'seller' : 'buyer'
  const orderPath = o.role === 'buyer' ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`
  const uploading = files.some((f) => f.progress < 100)
  const paidStr = o.paidAt ? `payment marked as sent ${fmtDate(o.paidAt)} at ${fmtTime(o.paidAt)}` : 'payment not yet marked'

  const add = (list: FileList | null) => {
    if (!list) return
    const next = Array.from(list).slice(0, 5 - files.length).filter((f) => {
      if (f.size > 10_000_000) { toast.error(`${f.name} is over 10 MB`); return false }
      return true
    }).map((f) => ({ id: crypto.randomUUID(), name: f.name, size: f.size, type: f.type, progress: 0, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined }))
    if (list.length + files.length > 5) toast.warning('Maximum 5 files')
    setFiles((x) => [...x, ...next])
  }
  const submit = async () => {
    setBusy(true)
    await sleep(1300)
    const d = openDispute({ orderId: o.id, reason: r.title, description: text, evidence: files.map((f) => f.name) })
    toast.success('Dispute filed', { description: `${d.id} — the ${cp} has been notified.` })
    nav(`/disputes/${d.id}`, { replace: true })
  }

  const back = step === 0 ? { to: orderPath, l: 'Back to order' } : { to: '', l: step === 1 ? 'Back to reason' : 'Back to evidence' }
  return (
    <div>
      {back.to ? <BackLink to={back.to}>{back.l}</BackLink> : <button onClick={() => setStep((s) => s - 1)} className="mb-5 text-sm text-ink-2 hover:text-ink">← {back.l}</button>}
      <Stepper tone="red" steps={DSP_STEPS} current={step} />
      <OrderStrip o={o} sub={paidStr} right="still reserved" />

      <AnimatePresence mode="wait">
        <m.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }} className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
          {step === 0 && (
            <>
              <Panel title="Why are you opening this dispute?" sub="Choose the closest reason — it decides what evidence we ask for" bodyClass="space-y-3">
                {reasons.map((x, i) => (
                  <button key={x.code} onClick={() => setReason(i)} className={cn('flex w-full items-center gap-4 rounded-[12px] border p-4 text-left transition-all', reason === i ? 'border-red/80 bg-red/[0.08]' : 'border-line bg-surface-2 hover:border-line-strong')}>
                    <span className={cn('grid size-9 place-items-center rounded-[8px]', reason === i ? 'bg-red text-white' : 'bg-surface-3 text-ink-2')}><x.icon className="size-4" /></span>
                    <span className="flex-1"><span className="block font-display text-[15px] font-semibold">{x.title}</span><span className="text-xs text-ink-3">{x.sub}</span></span>
                    <Radio on={reason === i} />
                  </button>
                ))}
              </Panel>
              <div className="space-y-5">
                <Panel title="What happens next">
                  <ol className="space-y-4">
                    {[['Funds stay frozen', `The ${o.qty.toFixed(2)} USDT stays reserved. Neither you nor the ${cp} can move it.`], ['Both sides submit evidence', `You and the ${cp} each get 24 hours to upload proof.`], ['A reviewer decides', 'An authorised BlackStreet reviewer reads the case and directs the custody partner.']].map(([t, d], i) => (
                      <li key={t} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-bold text-ink-2">{i + 1}</span><div><p className="font-display text-sm font-semibold">{t}</p><p className="text-[13px] text-ink-2">{d}</p></div></li>
                    ))}
                  </ol>
                </Panel>
                <Notice tone="amber" icon={TriangleAlert} title="False disputes carry penalties">Opening a dispute you know to be untrue can suspend your account and forfeit your completion rating.</Notice>
                <Button block size="lg" iconRight={ArrowRight} className="group" onClick={() => setStep(1)}>Continue to evidence<Shine /></Button>
                <Button block variant="ghost" onClick={() => nav(orderPath)}>Cancel</Button>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="space-y-5">
                <Panel title="Describe what happened" sub="Be specific — reviewers read this first">
                  <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 1500))} rows={6} autoFocus
                    placeholder={o.role === 'buyer' ? `e.g. I transferred ₦${o.ngn.toLocaleString()} from my GTBank account at 22:09 using the narration ${o.id}…` : `e.g. The buyer marked ${o.id} as paid but no credit has arrived in my account…`}
                    className="w-full resize-none rounded-[12px] border border-gold/70 bg-surface-2 p-4 text-sm leading-relaxed outline-none placeholder:text-ink-3 focus:shadow-[0_0_0_4px_#d5ad6218]" />
                  <div className="mt-2 flex justify-between text-xs text-ink-3"><span>Include dates, times, amounts and the narration you used.</span><span className={cn('font-mono', text.length < 40 && 'text-amber')}>{text.length} / 1500</span></div>
                </Panel>
                <Panel title="Supporting evidence" sub="Bank statements and receipts carry the most weight" bodyClass="space-y-3">
                  <input ref={input} type="file" multiple accept="image/png,image/jpeg,application/pdf" hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
                  <button onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }}
                    className={cn('flex w-full flex-col items-center rounded-[12px] border border-dashed py-8 transition-colors', drag ? 'border-gold bg-gold/[0.06]' : 'border-line-strong bg-surface-2 hover:border-ink-3')}>
                    <m.span animate={drag ? { y: -4 } : { y: 0 }} className="grid size-10 place-items-center rounded-full bg-surface-3 text-ink-2"><CloudUpload className="size-5" /></m.span>
                    <p className="mt-3 font-display font-semibold">Drag files here or browse</p><p className="text-xs text-ink-3">PNG, JPG or PDF · up to 10 MB each · maximum 5 files</p>
                  </button>
                  <AnimatePresence>
                    {files.map((f) => (
                      <m.div key={f.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="relative flex items-center gap-3 overflow-hidden rounded-[12px] border border-line bg-surface-2 px-4 py-3">
                        {f.url ? <img src={f.url} alt="" className="size-9 rounded-[6px] object-cover" /> : <span className="grid size-9 place-items-center rounded-[8px] bg-surface-3 text-ink-2">{f.type.includes('pdf') ? <FileText className="size-4" /> : <FileImage className="size-4" />}</span>}
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{f.name}</p><p className="text-[11px] text-ink-3">{kb(f.size)} · {f.progress < 100 ? `uploading ${Math.round(f.progress)}%` : 'uploaded'}</p></div>
                        {f.progress < 100 ? <Badge tone="amber" icon={Loader2}>Uploading</Badge> : <Badge tone="green" icon={CheckCircle2}>Uploaded</Badge>}
                        <button onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))} className="text-ink-3 hover:text-ink" aria-label="Remove"><X className="size-4" /></button>
                        {f.progress < 100 && <span className="absolute bottom-0 left-0 h-0.5 bg-gold transition-[width]" style={{ width: `${f.progress}%` }} />}
                      </m.div>
                    ))}
                  </AnimatePresence>
                </Panel>
              </div>
              <div className="space-y-5">
                <Panel title="Evidence that helps">
                  <ul className="space-y-2.5 text-[13px]">
                    {[['Full bank statement line showing the debit', true], ['Transaction reference from your bank', true], ['In-app chat history with the counterparty', true], ['Cropped screenshots with no account details', false], ['Screenshots of a pending transfer', false]].map(([t, ok]) => (
                      <li key={t as string} className={cn('flex items-center gap-2.5', ok ? 'text-ink-2' : 'text-ink-3')}>{ok ? <CheckCircle2 className="size-4 text-green" /> : <XCircle className="size-4 text-red" />}{t as string}</li>
                    ))}
                  </ul>
                </Panel>
                <Notice icon={ShieldCheck} title="Your evidence is handled privately">Files are shared only with the reviewer and the counterparty's redacted case view. Never upload your PIN, password or full card number.</Notice>
                <Button block size="lg" icon={Scale} disabled={text.trim().length < 40 || uploading} className="group" onClick={() => setStep(2)}>Review dispute<Shine /></Button>
                {text.trim().length < 40 && <p className="-mt-2 text-center text-xs text-ink-3">Write at least 40 characters to continue</p>}
                <Button block variant="ghost" onClick={() => setStep(0)}>Back</Button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-5">
                <Panel title="Dispute summary" sub="Check every detail — this is what the reviewer sees" action={<button onClick={() => setStep(0)} className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Pencil className="size-3.5" />Edit</button>}>
                  <ReasonCard r={r} />
                  <CaseFacts o={o} />
                </Panel>
                <Panel title="Your statement" sub={`${text.length} characters · submitted as written`} action={<button onClick={() => setStep(1)} className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Pencil className="size-3.5" />Edit</button>}>
                  <p className="rounded-[10px] border-l-2 border-line-strong bg-surface-2 p-4 text-sm leading-relaxed whitespace-pre-wrap text-ink-2">{text}</p>
                </Panel>
                <Panel title="Attached evidence" sub={`${files.length} file${files.length === 1 ? '' : 's'} · ${kb(files.reduce((a, f) => a + f.size, 0))} total`} bodyClass="space-y-3">
                  {files.length === 0 && <p className="text-sm text-amber">No files attached. Disputes without evidence are rarely decided in your favour.</p>}
                  {files.map((f) => (
                    <div key={f.id} className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4 py-3">
                      <span className="grid size-9 place-items-center rounded-[8px] bg-surface-3 text-ink-2">{f.type.includes('pdf') ? <FileText className="size-4" /> : <FileImage className="size-4" />}</span>
                      <div className="flex-1"><p className="text-sm font-medium">{f.name}</p><p className="text-[11px] text-ink-3">{kb(f.size)} · {f.type.includes('pdf') ? 'PDF document' : 'Image'}</p></div>
                      {f.url && <a href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-ink-3 hover:text-ink"><Eye className="size-3.5" />Preview</a>}
                    </div>
                  ))}
                </Panel>
                <section className="rounded-[16px] border border-gold/70 bg-surface p-5">
                  <p className="mb-4 flex items-center gap-2 font-display text-[17px] font-semibold"><ShieldCheck className="size-4 text-gold" />Declaration</p>
                  <div className="space-y-3">
                    <Checkbox checked={decl[0]!} onChange={(v) => setDecl([v, decl[1]!])}><span className="text-sm">Everything I have stated above is true and the evidence I uploaded is unaltered.</span></Checkbox>
                    <Checkbox checked={decl[1]!} onChange={(v) => setDecl([decl[0]!, v])}><span className="text-sm">I understand that a BlackStreet reviewer may contact me and that knowingly false disputes can suspend my account.</span></Checkbox>
                  </div>
                </section>
              </div>
              <div className="space-y-5">
                <Panel title="After you submit">
                  <Timeline items={[
                    { title: 'Dispute filed', body: `A case opens and ${p.name} is notified.`, state: 'fail', icon: Flag, time: 'Immediately' },
                    { title: `${cp === 'seller' ? 'Seller' : 'Buyer'} responds`, body: `${p.name} uploads their side of the evidence.`, state: 'active', icon: Clock, time: 'Within 24h' },
                    { title: 'Reviewer assessment', body: 'An authorised reviewer reads both submissions.', state: 'todo', icon: Gavel, time: '24 – 72h' },
                    { title: 'Outcome issued', body: `Escrow is released to the winning side.`, state: 'todo', icon: Flag, time: 'Up to 5 days' },
                  ]} />
                </Panel>
                <Notice icon={Lock} title="Escrow stays frozen">The {o.qty.toFixed(2)} USDT remains reserved for the whole review. No one can move it until the outcome is issued.</Notice>
                <Button block size="lg" icon={Gavel} loading={busy} disabled={!decl.every(Boolean)} className="group" onClick={submit}>Submit dispute<Shine /></Button>
                <Button block variant="ghost" onClick={() => setStep(1)}>Back to evidence</Button>
              </div>
            </>
          )}
        </m.div>
      </AnimatePresence>
    </div>
  )
}

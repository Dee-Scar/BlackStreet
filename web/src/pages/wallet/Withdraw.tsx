import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Landmark, Plus, Lock, Smartphone, CheckCircle2, ArrowUpRight, KeyRound } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type Txn } from '@/store/app'
import { AmountInput, BackLink, Badge, Button, Chip, LinkMore, Notice, OptionCard, OtpInput, Panel, Row, Modal, Field, Select } from '@/components/ui'
import { Shine } from '@/components/fx'
import { SuccessDialog } from '@/components/SuccessDialog'
import { formatInputAmount, ngn, parseAmount, sleep, mmss } from '@/lib/utils'
import { useCountdown } from '@/components/ui'
import { LIVE } from '@/lib/env'
import { PayoutCodeInput, confirmPayoutCode, usePayoutOn } from '@/components/live/PayoutCode'
import { payoutFee, withPin, liveErr } from '@/lib/liveMoney'
import { LiveAddBank } from '@/components/live/AddBank'

export default function Withdraw() {
  useTitle('Withdraw funds', LIVE ? 'Paid out by Paystack to your own bank account' : 'Simulated withdrawal · prototype only')
  const w = useApp((s) => s.wallet)
  const user = useApp((s) => s.user)
  const banks = useApp((s) => s.bankAccounts)
  const withdraw = useApp((s) => s.withdraw)
  const addBank = useApp((s) => s.addBank)
  const setPinStore = useApp((s) => s.setPin)
  const nav = useNavigate()
  const [bank, setBank] = useState(banks.find((b) => b.isDefault)?.id ?? banks[0]?.id)
  const [amt, setAmt] = useState('350,000.00')
  const [pin, setPin] = useState('')
  const [code, setCode] = useState('')
  const needCode = usePayoutOn() && LIVE
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<Txn | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [nb, setNb] = useState({ bank: 'Zenith Bank', acct: '' })
  const [expires] = useState(() => Date.now() + 292_000)
  const left = useCountdown(expires)
  const n = parseAmount(amt)
  const fee = LIVE ? payoutFee(n) : 50
  const b = banks.find((x) => x.id === bank)
  const err = n <= 0 ? 'Enter an amount' : n + fee > w.available ? 'That’s more than your available balance' : n < 1000 ? 'Minimum withdrawal is ₦1,000' : ''
  const can = !err && pin.length === 4 && (!needCode || code.length === 6) && !!b
  const pct = (p: number) => setAmt(formatInputAmount(String(Math.floor((w.available - fee) * p))) + '.00')

  return (
    <div>
      <BackLink to="/wallet">Back to wallet</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Withdraw to" sub="Only accounts in your own name can be used" action={<LinkMore to="/settings/payments">Manage</LinkMore>} bodyClass="space-y-3">
            {banks.map((x) => <OptionCard key={x.id} selected={bank === x.id} onClick={() => setBank(x.id)} icon={Landmark} title={`${x.bank} ••••${x.last4}`} sub={`${user.name} · saved account`} meta={x.isDefault ? 'Default' : undefined} />)}
            <OptionCard selected={false} onClick={() => setAddOpen(true)} icon={Plus} title="Add a new bank account" sub="Requires name match verification" />
          </Panel>
          <Panel title="Amount">
            <p className="mb-3 text-sm text-ink-2">How much are you withdrawing?</p>
            <AmountInput value={amt} onChange={(v) => setAmt(formatInputAmount(v))} />
            <p className={`mt-2 text-xs ${err && n > 0 ? 'text-red' : 'text-ink-3'}`}>{err && n > 0 ? err : <>Available {ngn(w.available)} · {ngn(w.reserved)} is reserved against active P2P orders and cannot be withdrawn</>}</p>
            <div className="mt-4 flex gap-2">
              <Chip onClick={() => pct(0.25)}>25%</Chip><Chip onClick={() => pct(0.5)}>50%</Chip><Chip onClick={() => pct(0.75)}>75%</Chip><Chip onClick={() => pct(1)}>Max available</Chip>
            </div>
          </Panel>
          <Panel title="Security verification" sub="Required for every withdrawal">
            {!user.pinSet && <Notice className="mb-4" tone="amber" icon={KeyRound} title="You haven’t set a transaction PIN yet">The 4 digits you enter below will become your PIN.</Notice>}
            <p className="mb-3 text-sm text-ink-2">Enter your 4-digit transaction PIN</p>
            <OtpInput length={4} value={pin} onChange={setPin} mask size={52} autoFocus={false} />
            {needCode && <PayoutCodeInput value={code} onChange={setCode} size={48} />}
            <p className="mt-3 text-xs text-ink-3">Your PIN is never displayed, stored in plain text or requested by BlackStreet support.</p>
            {!LIVE && <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-4 py-3">
              <span className="grid size-8 place-items-center rounded-[8px] bg-green-soft text-green"><Smartphone className="size-4" /></span>
              <div className="flex-1"><p className="text-sm font-medium">Two-factor code sent to your authenticator</p><p className="font-mono text-[11px] text-ink-3">Expires in {mmss(left)}</p></div>
              <Badge tone="green" icon={CheckCircle2}>Verified</Badge>
            </div>}
          </Panel>
          <div className="flex items-center gap-4">
            <Button size="lg" icon={ArrowUpRight} disabled={!can} loading={loading} className="group" onClick={async () => {
              if (needCode && !(await confirmPayoutCode(code))) { setCode(''); return }
              setLoading(true)
              if (LIVE) {
                try {
                  const { walletApi } = await import('@/lib/api')
                  const r = await withPin(pin, (p) => walletApi.withdraw({ amount: n, bankId: b!.id, pin: p }))
                  setDone({ id: r.reference, kind: 'withdrawal', title: 'Withdrawal to bank', sub: `${b!.bank} ••••${b!.last4}`, amount: -(n + r.fee), status: 'processing', at: Date.now() })
                } catch (e) { toast.error('Withdrawal failed', { description: await liveErr(e) }); setPin('') }
                setLoading(false); return
              }
              await sleep(1100)
              if (!user.pinSet) setPinStore()
              setDone(withdraw(n, fee, `${b!.bank} ••••${b!.last4}`)); setLoading(false)
            }}>Withdraw {ngn(n)}<Shine /></Button>
            <Button variant="ghost" size="lg" onClick={() => nav('/wallet')}>Cancel</Button>
          </div>
        </div>
        <div className="space-y-5">
          <Panel title="Withdrawal summary">
            <Row label="Withdrawal amount" value={ngn(n)} />
            <Row label="Network / bank fee" value={ngn(fee)} />
            <Row label="Debited from" value="Available balance" />
            <Row label="Arrival" value={LIVE ? 'Usually within minutes' : 'Within 10 minutes (simulated)'} />
            <div className="mt-2 border-t border-line pt-2"><Row label="Total debited" value={ngn(n + fee)} strong valueClass="text-2xl" /></div>
          </Panel>
          <Panel title="Balance after withdrawal">
            <Row label="Available now" value={ngn(w.available)} />
            <Row label="Available after" value={ngn(Math.max(0, w.available - n - fee))} valueClass="text-green" />
            <Row label="Reserved (unchanged)" value={ngn(w.reserved)} valueClass="text-gold" />
            <Row label="Pending (unchanged)" value={ngn(w.pending)} valueClass="text-amber" />
          </Panel>
          <Notice tone="gold" icon={Lock} title="Reserved funds are excluded">{ngn(w.reserved)} is committed to active P2P orders. It becomes withdrawable only after those orders complete or are cancelled.</Notice>
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} width={460}>
        {LIVE ? (<><h2 className="font-display text-2xl font-bold">Add a bank account</h2><LiveAddBank className="mt-6" onCancel={() => setAddOpen(false)} onDone={(id) => { setAddOpen(false); setBank(id) }} /></>) : (<>
        <h2 className="font-display text-2xl font-bold">Add a bank account</h2>
        <p className="mt-1 text-sm text-ink-2">The account name must match {user.name}.</p>
        <div className="mt-6 space-y-4">
          <Select label="Bank" value={nb.bank} onChange={(v) => setNb({ ...nb, bank: v })} options={['Zenith Bank', 'GTBank', 'Access Bank', 'First Bank', 'Kuda Bank', 'UBA']} />
          <Field label="Account number" inputMode="numeric" maxLength={10} value={nb.acct} onChange={(e) => setNb({ ...nb, acct: e.target.value.replace(/\D/g, '') })} valid={nb.acct.length === 10} hint={nb.acct.length === 10 ? `Name matched: ${user.name.toUpperCase()}` : '10-digit NUBAN'} />
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button disabled={nb.acct.length !== 10} onClick={() => { addBank(nb.bank, nb.acct.slice(-4)); setAddOpen(false); setTimeout(() => setBank(useApp.getState().bankAccounts.at(-1)!.id)); toast.success('Bank account added') }}>Add account</Button>
        </div>
      </>)}
      </Modal>

      <SuccessDialog open={!!done} onClose={() => nav('/wallet')} title="Withdrawal on its way"
        actions={<><Button variant="outline" onClick={() => nav(`/wallet/history/${done?.id}`)}>Track it</Button><Button onClick={() => nav('/wallet')}>Back to wallet</Button></>}>
        {ngn(n)} to {b?.bank} ••••{b?.last4}. It shows as pending until the bank settles — usually within {LIVE ? 'a few minutes' : '10 minutes (simulated in ~12 seconds)'}.
      </SuccessDialog>
    </div>
  )
}

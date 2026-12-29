import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Landmark, CreditCard, Bitcoin, Check, TriangleAlert, ShieldCheck } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp, type Txn } from '@/store/app'
import { AmountInput, BackLink, Button, Chip, CopyBtn, Notice, OptionCard, Panel, Row } from '@/components/ui'
import { Shine } from '@/components/fx'
import { SuccessDialog } from '@/components/SuccessDialog'
import { formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import LiveDeposit from '@/components/live/Deposit'

export default function DepositPage() {
  return LIVE ? <LiveDeposit desktop /> : <Deposit />
}

function Deposit() {
  useTitle('Deposit funds', 'Simulated deposit · prototype only')
  const deposit = useApp((s) => s.deposit)
  const user = useApp((s) => s.user)
  const nav = useNavigate()
  const [method, setMethod] = useState<'bank' | 'card' | 'usdt'>('bank')
  const [amt, setAmt] = useState('500,000.00')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<Txn | null>(null)
  const [ref] = useState(() => `BS-DEP-${Math.floor(55121 + Math.random() * 400)}`)
  const n = parseAmount(amt)
  const fee = method === 'card' ? Math.round(n * 0.015) : 0
  const err = n < 1000 ? 'Minimum deposit is ₦1,000' : n > 10_000_000 ? 'Maximum is ₦10,000,000 per day' : ''
  const methodName = { bank: 'bank transfer', card: 'debit card', usdt: 'USDT (TRC-20)' }[method]

  return (
    <div>
      <BackLink to="/wallet">Back to wallet</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          <Panel title="Choose a deposit method" sub="All methods are simulated in this prototype" bodyClass="space-y-3">
            <OptionCard selected={method === 'bank'} onClick={() => setMethod('bank')} icon={Landmark} title="Bank transfer" sub="Pay into your BlackStreet virtual account" meta="Instant" />
            <OptionCard selected={method === 'card'} onClick={() => setMethod('card')} icon={CreditCard} title="Debit card" sub="Visa, Mastercard or Verve · 1.5% fee" meta="~2 min" />
            <OptionCard selected={method === 'usdt'} onClick={() => setMethod('usdt')} icon={Bitcoin} title="USDT (TRC-20)" sub="Deposit stablecoin to your wallet address" meta="~5 min" />
          </Panel>
          <Panel title="Amount">
            <p className="mb-3 text-sm text-ink-2">How much are you depositing?</p>
            <AmountInput value={amt} onChange={(v) => setAmt(formatInputAmount(v))} />
            <p className={`mt-2 text-xs ${err ? 'text-red' : 'text-ink-3'}`}>{err || 'Minimum ₦1,000 · maximum ₦10,000,000 per day'}</p>
            <div className="mt-4 flex gap-2">
              {[50000, 100000, 500000, 1000000].map((v) => <Chip key={v} active={n === v} onClick={() => setAmt(formatInputAmount(String(v)) + '.00')}>{ngn(v, 0)}</Chip>)}
            </div>
          </Panel>
          {method === 'bank' && (
            <Panel title="Your virtual account" sub="Transfer from a bank account in your own name">
              <Row label="Bank name" value="Providus Bank (simulated)" />
              <Row label="Account number" value={<span className="flex items-center gap-2 font-mono">9901 4472 10<CopyBtn text="9901447210" small /></span>} />
              <Row label="Account name" value={`${user.name} / BlackStreet`} />
              <Row label="Deposit reference" value={<span className="flex items-center gap-2 font-mono">{ref}<CopyBtn text={ref} small /></span>} />
              <Notice className="mt-3" tone="amber" icon={TriangleAlert} title="No money will actually move">This virtual account is illustrative. A production deposit requires an authorised payment partner and account verification.</Notice>
            </Panel>
          )}
          {method === 'usdt' && (
            <Panel title="Your USDT address" sub="TRON (TRC-20) network only">
              <Row label="Network" value="TRON · TRC-20" />
              <Row label="Address" value={<span className="flex items-center gap-2 font-mono text-[13px]">TQ7m…X9fBs2<CopyBtn text="TQ7mBlackStreetSimX9fBs2" small /></span>} />
              <Notice className="mt-3" tone="amber" icon={TriangleAlert} title="Send only USDT on TRC-20">Other assets or networks will be lost. This address is simulated.</Notice>
            </Panel>
          )}
          <div className="flex items-center gap-4">
            <Button size="lg" icon={Check} loading={loading} disabled={!!err} className="group" onClick={async () => { setLoading(true); await sleep(1100); setDone(deposit(n, methodName)); setLoading(false) }}>
              {method === 'bank' ? 'I have sent the transfer' : method === 'card' ? `Pay ${ngn(n + fee)}` : 'I have sent the USDT'}<Shine />
            </Button>
            <Button variant="ghost" size="lg" onClick={() => nav('/wallet')}>Cancel</Button>
          </div>
        </div>
        <div className="space-y-5">
          <Panel title="Deposit summary">
            <Row label="Deposit amount" value={ngn(n)} />
            <Row label="Processing fee" value={ngn(fee)} />
            <Row label="Credited to" value="Available balance" />
            <Row label="Estimated time" value={method === 'bank' ? 'Instant (simulated)' : method === 'card' ? '~2 min (simulated)' : '~5 min (simulated)'} />
            <div className="mt-2 border-t border-line pt-2"><Row label="You receive" value={ngn(n)} strong valueClass="text-green text-2xl" /></div>
          </Panel>
          <Panel title="Deposit limits">
            <Row label="Per transaction" value="₦10,000,000" />
            <Row label="Daily remaining" value="₦9,500,000" />
            <Row label="Monthly remaining" value="₦47,200,000" />
            <Row label="Verification tier" value={`Tier ${user.tier}`} />
          </Panel>
          <Notice icon={ShieldCheck} title="Deposits only from your own account">Third-party deposits are held for review. BlackStreet never asks for your PIN or one-time codes.</Notice>
        </div>
      </div>
      <SuccessDialog open={!!done} onClose={() => nav('/wallet')} title={`${ngn(n)} deposited`}
        actions={<><Button variant="outline" onClick={() => nav(`/wallet/history/${done?.id}`)}>View receipt</Button><Button onClick={() => nav('/wallet')}>Back to wallet</Button></>}>
        Credited to your available balance. Reference <span className="font-mono text-ink">{done?.id}</span>.
      </SuccessDialog>
    </div>
  )
}

import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ExternalLink, Download, Scale, MessageSquare, FileClock, SearchX } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, BackLink, Button, CopyBtn, Empty, IconBox, Notice, Panel, Row, StatusBadge, Timeline, Verified } from '@/components/ui'
import { Reveal } from '@/components/fx'
import { sellerById } from '@/data/p2p'
import { orderTimeline } from '@/pages/p2p/timeline'
import { useHistory } from './History'
import { Money, txVisual } from './shared'
import { downloadText, fmtDate, fmtTimeSec, ngn } from '@/lib/utils'

export default function TxDetails() {
  const { id } = useParams()
  const all = useHistory()
  const orders = useApp((s) => s.orders)
  const nav = useNavigate()
  const t = all.find((x) => x.id === id)
  useTitle('Transaction details', id)
  if (!t) return <div className="card"><Empty icon={SearchX} title="Transaction not found" action={<Button to="/wallet/history">Back to history</Button>}>We couldn’t find {id}.</Empty></div>

  const o = orders.find((x) => x.id === (t.orderId ?? t.id))
  const s = o ? sellerById(o.sellerId) : undefined
  const v = txVisual(t)
  const receipt = () => {
    downloadText(`${t.id}-receipt.txt`, [
      'BLACKSTREET — TRANSACTION RECEIPT (SIMULATED)', '', `Reference: ${t.id}`, `Type: ${t.title}`, `Detail: ${t.sub}`, `Amount: ${ngn(t.amount)}`, t.meta ? `Meta: ${t.meta}` : '',
      `Status: ${t.status}`, `Date: ${fmtDate(t.at)} ${fmtTimeSec(t.at)} WAT`, '', 'Prototype — no real funds moved.',
    ].join('\n'))
    toast.success('Receipt downloaded')
  }

  return (
    <div>
      <BackLink to="/wallet/history">Back to transaction history</BackLink>
      <Reveal>
        <section className="card mb-5 flex items-center gap-5 p-6">
          <IconBox icon={v.icon} tone={v.tone} size={52} />
          <div className="flex-1">
            <div className="flex items-center gap-3"><h2 className="font-display text-2xl font-bold">{t.title}</h2><StatusBadge status={t.status} /></div>
            <p className="mt-1 font-mono text-xs text-ink-3">{t.id} &nbsp;·&nbsp; {fmtDate(t.at)} at {fmtTimeSec(t.at)} WAT</p>
          </div>
          <div className="text-right">
            <Money value={t.amount} signed className="font-display text-[32px] font-bold" />
            {t.meta && <p className="text-[13px] text-ink-3">{t.meta.includes('USDT') ? `for ${t.meta}` : t.meta}</p>}
          </div>
        </section>
      </Reveal>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <div className="space-y-5">
          {o ? (
            <Panel title="Escrow progress" sub="Shared timeline — both parties see exactly this"><Timeline items={orderTimeline(o, { detailed: true })} /></Panel>
          ) : (
            <Panel title="Activity" sub="Every state change for this reference">
              <Timeline items={[
                { title: 'Initiated', body: t.sub, state: 'done', time: fmtTimeSec(t.at) },
                { title: t.status === 'processing' ? 'Processing with partner bank' : t.status === 'failed' ? 'Declined' : 'Settled', body: t.status === 'processing' ? 'Usually completes within 10 minutes.' : t.status === 'failed' ? 'No money was moved. You can retry.' : 'Funds landed. Receipt is available.', state: t.status === 'processing' ? 'active' : t.status === 'failed' ? 'fail' : 'done', time: t.status === 'processing' ? undefined : fmtTimeSec(t.at + 40_000) },
              ]} />
            </Panel>
          )}
          <Panel title={o ? 'Order details' : 'Details'}>
            <Row label={o ? 'Order reference' : 'Reference'} value={<span className="flex items-center gap-2">{t.id}<CopyBtn text={t.id} small /></span>} />
            {o && <Row label="Offer reference" value={<span className="flex items-center gap-2">{o.offerId}<CopyBtn text={o.offerId} small /></span>} />}
            {o && <Row label="Order type" value={`${o.role === 'buyer' ? 'Buy' : 'Sell'} USDT with NGN`} />}
            {o && <Row label="Rate" value={`${ngn(o.rate)} per USDT`} />}
            <Row label="Payment method" value={o ? `${o.method} · GTBank` : t.sub} />
            {o && <Row label="Payment window" value="30 minutes" />}
            <Row label="Custody partner" value="Simulated custody (prototype)" />
            <Row label={o ? 'Escrow fee' : 'Fee'} value={o ? `${ngn(0)} — paid by seller` : ngn(t.kind === 'withdrawal' ? 50 : 0)} />
          </Panel>
        </div>
        <div className="space-y-5">
          {o && (
            <Panel title="Amount breakdown">
              <Row label="You pay" value={o.role === 'buyer' ? ngn(o.ngn) : `${o.qty.toFixed(2)} USDT`} />
              <Row label="You receive" value={o.role === 'buyer' ? `${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT` : ngn(o.ngn)} />
              <Row label="Reserved by seller" value={`${o.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDT`} valueClass="text-gold" />
              <Row label="Platform fee" value={ngn(0)} />
            </Panel>
          )}
          {s && (
            <Panel title="Counterparty">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Avatar name={s.name} size={42} /><div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display font-semibold">{s.name}{s.verified && <Verified />}</p><p className="text-xs text-ink-3">{s.orders.toLocaleString()} orders · {s.completion}% completion</p></div></div>
              <Button block variant="outline" icon={MessageSquare} className="mt-4" to="/messages">Message {o!.role === 'buyer' ? 'seller' : 'buyer'}</Button>
            </Panel>
          )}
          <Panel title="Actions" bodyClass="space-y-2.5">
            {o && <Button block icon={ExternalLink} onClick={() => nav(o.role === 'buyer' ? `/p2p/orders/${o.id}` : `/p2p/sell/${o.id}`)}>Open P2P order</Button>}
            <Button block variant="secondary" icon={Download} onClick={receipt}>Download receipt</Button>
            {o && ['reserved', 'paid'].includes(o.status) && <Button block variant="danger" icon={Scale} onClick={() => nav(`/disputes/new/${o.id}`)}>Open a dispute</Button>}
            {o?.disputeId && <Button block variant="danger" icon={Scale} onClick={() => nav(`/disputes/${o.disputeId}`)}>View dispute</Button>}
          </Panel>
          <Notice icon={FileClock} title="Every state change is logged">Timestamps, actors and reasons are written to an immutable audit trail that support and compliance can review.</Notice>
        </div>
      </div>
    </div>
  )
}

import { useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { CheckCircle2, Download, Plus, ArrowUpRight, ShieldCheck, SearchX } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { BackLink, Badge, Button, Empty, IconBox, Panel, Row } from '@/components/ui'
import { NumberTicker, Shine, Stagger, Item } from '@/components/fx'
import { assets, assetBySym, NGN_PER_USD, useCrypto, useLivePrices } from '@/data/markets'
import { downloadText, fmtDate, fmtTime, fmtTimeSec } from '@/lib/utils'
import { CoinIcon } from './CryptoMarkets'

const usd = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function CryptoComplete() {
  const { id = '' } = useParams()
  const t = useCrypto((s) => s.trades.find((x) => x.id === id))
  const holdings = useCrypto((s) => s.holdings)
  const wallet = useApp((s) => s.wallet)
  const { prices } = useLivePrices()
  useTitle(t?.side === 'sell' ? 'Sale complete' : 'Purchase complete', `Order ${id}`)
  if (!t) return <div className="card"><Empty icon={SearchX} title="Receipt not found" action={<Button to="/crypto">Back to crypto</Button>} /></div>
  const a = assetBySym(t.sym)!
  const payCcy = t.sym === 'USDT' ? 'NGN' : 'USDT'
  const dp = a.stable ? 2 : a.price > 1000 ? 5 : 4
  const bal = (s: string) => (s === 'USDT' ? wallet.usdt : holdings[s] ?? 0)
  const owned = assets.filter((x) => bal(x.sym) > 0)
  const total = owned.reduce((acc, x) => acc + bal(x.sym) * prices[x.sym]!, 0)
  const paid = t.side === 'buy' ? `${t.usdt.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${payCcy}` : `${t.qty.toFixed(dp)} ${t.sym}`
  const got = t.side === 'buy' ? `${t.qty.toFixed(dp)} ${t.sym}` : `${t.usdt.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${payCcy}`

  const download = () => downloadText(`${t.id}-receipt.txt`, ['BLACKSTREET — CRYPTO RECEIPT (SIMULATED)', '', `Order: ${t.id}`, `Type: Market ${t.side}`, `Paid: ${paid}`, `Received: ${got}`, `Rate: 1 ${t.sym} = ${usd(t.rate)}`, `Network fee: ${usd(t.netFee)}`, `BlackStreet fee: ${usd(t.fee)}`, `Settled: ${fmtDate(t.at)} ${fmtTimeSec(t.at)}`].join('\n'))

  return (
    <div>
      <BackLink to="/crypto">Back to crypto</BackLink>
      <m.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 rounded-[16px] border border-green/60 bg-[linear-gradient(120deg,#24c78a12,transparent_60%)] p-6">
        <div className="flex items-start gap-4">
          <m.span initial={{ scale: 0.4, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}><IconBox icon={CheckCircle2} tone="green" size={52} className="rounded-[12px]" /></m.span>
          <div><div className="flex items-center gap-3"><h2 className="font-display text-[26px] font-bold">You {t.side === 'buy' ? 'bought' : 'sold'} {t.qty.toFixed(dp)} {t.sym}</h2><Badge tone="green" icon={CheckCircle2}>Settled</Badge></div>
            <p className="mt-1 text-[13px] text-ink-2">Settled instantly at {fmtDate(t.at)}, {fmtTime(t.at)}. {t.side === 'buy' ? `Your ${a.name} is already in your BlackStreet wallet.` : `The proceeds are in your ${payCcy} balance.`}</p></div>
        </div>
        <Stagger className="mt-5 grid grid-cols-3 gap-3">
          {[['You paid', paid, ''], ['You received', got, 'text-green'], [`New ${t.sym} balance`, `${bal(t.sym).toFixed(dp)} ${t.sym}`, '']].map(([l, v, c]) => (
            <Item key={l} className="rounded-[12px] border border-line bg-surface-2/70 px-4 py-3"><p className="text-[11px] text-ink-3">{l}</p><p className={`mt-0.5 font-display text-lg font-bold ${c}`}>{v}</p></Item>
          ))}
        </Stagger>
      </m.section>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <Panel title="Receipt" sub={`Order ${t.id} · ${fmtDate(t.at)} at ${fmtTime(t.at)}`} action={<button onClick={download} className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Download className="size-3.5" />Download</button>}>
          <div className="text-[13px]">
            {[['Order reference', t.id], ['Type', `Market ${t.side}`], ['Amount paid', paid], ['Amount received', got], ['Execution rate', `1 ${t.sym} = ${usd(t.rate)}`], ['Network fee', usd(t.netFee)], ['BlackStreet fee', `${usd(t.fee)} (0.25%)`], ['Settled at', `${fmtDate(t.at)}, ${fmtTimeSec(t.at)} WAT`]].map(([l, v]) => <Row key={l} className="py-1.5" label={l} value={<span className="font-mono">{v}</span>} />)}
          </div>
          <div className="mt-4 flex items-center justify-between rounded-[12px] bg-green/[0.09] px-4 py-3.5"><span className="text-xs font-semibold text-ink-2">Credited to wallet</span><span className="font-display text-xl font-bold text-green">{got}</span></div>
        </Panel>
        <div className="space-y-5">
          <Panel title="Your portfolio now">
            <p className="font-display text-[28px] font-bold"><NumberTicker value={total} format={usd} /></p>
            <p className="text-xs text-ink-3">₦{Math.round(total * NGN_PER_USD).toLocaleString()} · across {owned.length} assets</p>
            <div className="mt-4 space-y-3">
              {owned.map((x) => <div key={x.sym} className="flex items-center gap-3"><CoinIcon sym={x.sym} color={x.color} /><div className="flex-1"><p className="text-sm font-semibold">{x.sym}</p><p className="font-mono text-[11px] text-ink-3">{bal(x.sym).toFixed(x.stable ? 2 : 5)} {x.sym}</p></div><p className="font-mono text-sm">{usd(bal(x.sym) * prices[x.sym]!)}</p></div>)}
            </div>
          </Panel>
          <div className="flex gap-3.5 rounded-[14px] border border-line bg-surface-2 p-4"><IconBox icon={ShieldCheck} tone="blue" size={34} /><div><p className="font-display font-semibold">Held by our custody partner</p><p className="mt-1 text-[13px] text-ink-2">Your crypto sits in segregated custody, not on an exchange. Withdraw to an external wallet any time.</p></div></div>
          <Button block size="lg" icon={Plus} className="group" to="/crypto">Buy more crypto<Shine /></Button>
          <Button block variant="ghost" icon={ArrowUpRight} onClick={() => toast('External withdrawals', { description: 'Available once your Tier 3 verification is complete.' })}>Withdraw to external wallet</Button>
          <Button block variant="ghost" className="text-ink-3" to="/wallet/history">View transaction history</Button>
        </div>
      </div>
    </div>
  )
}

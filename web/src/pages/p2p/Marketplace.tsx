import { useEffect, useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ListChecks, Plus, Coins, Banknote, Calculator, Landmark, ArrowUpDown, ShieldCheck, Filter, RefreshCw } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Avatar, Button, Empty, IconBox, Segmented, Select, Verified } from '@/components/ui'
import { Shine, Reveal } from '@/components/fx'
import { offers as allOffers, sellerById, methodColor } from '@/data/p2p'
import { useApp } from '@/store/app'
import { cn, ngn, parseAmount, formatInputAmount } from '@/lib/utils'

export default function P2PMarketplace() {
  useTitle('P2P Escrow', 'Trade with escrow protection · simulated')
  const nav = useNavigate()
  const myOffers = useApp((s) => s.myOffers)
  const [side, setSide] = useState<'buy' | 'sell'>('buy')
  const [asset, setAsset] = useState('USDT')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('Any method')
  const [sort, setSort] = useState('Best rate')
  const [jitter, setJitter] = useState(0)
  const [tick, setTick] = useState(30)

  useEffect(() => {
    const t = setInterval(() => setTick((v) => { if (v <= 1) { setJitter((Math.random() - 0.5) * 1.2); return 30 } return v - 1 }), 1000)
    return () => clearInterval(t)
  }, [])

  const list = useMemo(() => {
    const amt = parseAmount(amount)
    const want = side === 'buy' ? 'sell' : 'buy'
    let l = allOffers.filter((o) => o.side === want && o.asset === asset && (method === 'Any method' || o.methods.includes(method)) && (!amt || (amt >= o.min && amt <= o.max)))
    l = [...l].sort((a, b) => {
      if (sort === 'Best rate') return side === 'buy' ? a.rate - b.rate : b.rate - a.rate
      if (sort === 'Fastest release') return parseInt(sellerById(a.sellerId)!.release.slice(1)) - parseInt(sellerById(b.sellerId)!.release.slice(1))
      return sellerById(b.sellerId)!.completion - sellerById(a.sellerId)!.completion
    })
    return l
  }, [side, asset, amount, method, sort])

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <Segmented id="p2pside" tone={side === 'buy' ? 'green' : 'red'} value={side} onChange={setSide} options={[{ value: 'buy', label: 'Buy' }, { value: 'sell', label: 'Sell' }]} />
        <div className="flex gap-2.5">
          <Button variant="outline" icon={ListChecks} to="/p2p/orders">My orders</Button>
          <Button icon={Plus} to="/p2p/offers/new" className="group">Create an offer<Shine /></Button>
        </div>
      </div>
      <div className="card mb-5 grid grid-cols-5 gap-3.5 p-4">
        <Select label="Asset" icon={Coins} value={asset} onChange={setAsset} options={['USDT', 'BTC', 'ETH']} />
        <Select label="Pay with" icon={Banknote} value="NGN" onChange={() => {}} options={[{ value: 'NGN', label: 'Nigerian Naira (NGN)' }]} />
        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">Amount</p>
          <div className="flex h-11 items-center gap-2.5 rounded-[10px] border border-line bg-surface-2 px-3.5 focus-within:border-gold">
            <Calculator className="size-4 text-ink-3" /><span className="text-sm text-ink-3">₦</span>
            <input value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} placeholder="Any amount" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
          </div>
        </div>
        <Select label="Payment method" icon={Landmark} value={method} onChange={setMethod} options={['Any method', 'Bank transfer', 'Mobile money', 'Wise', 'Opay']} />
        <Select label="Sort by" icon={ArrowUpDown} value={sort} onChange={setSort} options={['Best rate', 'Fastest release', 'Highest completion']} />
      </div>
      <Reveal>
        <div className="mb-6 flex gap-4 rounded-[16px] border border-line bg-surface p-5">
          <IconBox icon={ShieldCheck} tone="green" size={34} />
          <div>
            <p className="font-display font-semibold">How escrow protection works on BlackStreet P2P</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-2">When you open a P2P order, the seller’s crypto is reserved by an appropriately authorised financial partner before you send any money. It is released only after the seller confirms your payment — or after a dispute is resolved. In this prototype the reservation and balances are simulated.</p>
            <Link to="/how-it-works#p2p" className="mt-1 inline-block text-[13px] font-semibold text-gold hover:underline">Read the full policy</Link>
          </div>
        </div>
      </Reveal>
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="text-ink-2">{list.length} verified {side === 'buy' ? 'sellers' : 'buyers'} available</span>
        <span className="flex items-center gap-1.5 text-xs text-ink-3"><RefreshCw className={cn('size-3', tick > 28 && 'animate-spin')} />Rates are indicative and refresh in {tick}s</span>
      </div>
      {side === 'sell' && myOffers.length > 0 && (
        <p className="mb-3 text-xs text-gold">You have {myOffers.length} published offer{myOffers.length > 1 ? 's' : ''} live — buyers can open orders against {myOffers.length > 1 ? 'them' : 'it'}.</p>
      )}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {list.length === 0 && <div className="card"><Empty icon={Filter} title="No offers match these filters" action={<Button onClick={() => { setAmount(''); setMethod('Any method') }}>Clear filters</Button>}>Try a different amount or payment method.</Empty></div>}
          {list.map((o, i) => {
            const s = sellerById(o.sellerId)!
            const rate = o.rate + jitter * (i % 2 ? 1 : -1) * 0.5
            return (
              <m.div layout key={o.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }} exit={{ opacity: 0, scale: 0.98 }}
                className="card group grid grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1.3fr)_minmax(0,1.3fr)_auto] items-center gap-6 px-5 py-4 transition-colors hover:border-line-strong hover:bg-[#1a1a1a]">
                <Link to={`/p2p/sellers/${s.id}`} className="flex items-center gap-3">
                  <Avatar name={s.name} size={40} />
                  <div className="min-w-0"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display text-[15px] font-semibold group-hover:text-gold">{s.name}{s.verified && <Verified />}</p><p className="text-xs text-ink-3">{s.orders.toLocaleString()} orders · <span className="text-green">{s.completion}%</span> · {s.release}</p></div>
                </Link>
                <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">RATE</p><m.p key={rate.toFixed(2)} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="font-display text-xl font-bold text-gold num">{ngn(rate)}</m.p></div>
                <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">ORDER LIMITS</p><p className="text-sm font-medium num">{ngn(o.min, 0)} – {ngn(o.max, 0)}</p><p className="text-xs text-ink-3">{o.available.toLocaleString(undefined, { minimumFractionDigits: 2 })} {o.asset} {o.side === 'sell' ? 'available' : 'wanted'}</p></div>
                <div><p className="text-[10px] font-semibold tracking-[0.14em] text-ink-3">PAYMENT</p><div className="mt-1 flex flex-wrap gap-1.5">{o.methods.map((mm) => <span key={mm} className="inline-flex items-center gap-1.5 rounded-[6px] bg-surface-3 px-2 py-0.5 text-[11px] text-ink-2"><span className={cn('h-2.5 w-[2px] rounded-full', methodColor[mm] ?? 'bg-ink-3')} />{mm}</span>)}</div></div>
                <Button onClick={() => nav(`/p2p/buy/${o.id}${amount ? `?amt=${parseAmount(amount)}` : ''}`)} className={cn('group/b w-[104px]', side === 'sell' ? 'bg-red text-white hover:bg-[#f05a5f] hover:shadow-[0_8px_30px_-8px_#e5484d99]' : 'bg-green text-on-gold hover:bg-[#2fd896] hover:shadow-[0_8px_30px_-8px_#24c78a99]')}>{side === 'buy' ? 'Buy' : 'Sell'} {o.asset}<Shine /></Button>
              </m.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}

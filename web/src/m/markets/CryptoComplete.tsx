import { useNavigate, useParams } from 'react-router-dom'
import { CircleCheck, Download, SearchX, Wallet, X } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { MBottomAction, MHeader, MIconBtn } from '@/components/mobile'
import { NGN_PER_USD, useCrypto } from '@/data/markets'
import { downloadText, fmtDate, fmtTime, ngn } from '@/lib/utils'
import { MDetails, MStatusGlyph, mBtn } from '@/m/p2p/shared'

export default function MCryptoComplete() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const t = useCrypto((s) => s.trades.find((x) => x.id === id))
  useTitle('Order filled')
  if (!t) return (
    <div>
      <MHeader back="/crypto" title="Receipt" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Receipt not found</p></div>
    </div>
  )
  const dp = t.sym === 'USDT' || t.sym === 'USDC' ? 2 : 6
  const value = t.usdt * NGN_PER_USD
  const dl = () => downloadText(`${t.id}.txt`, ['BLACKSTREET — CRYPTO RECEIPT (SIMULATED)', '', `Order: ${t.id}`, `${t.side === 'buy' ? 'Bought' : 'Sold'}: ${t.qty.toFixed(dp)} ${t.sym}`, `Price: ${ngn(t.rate * NGN_PER_USD)} / ${t.sym}`, `Value: ${ngn(value)}`, `Filled: ${fmtDate(t.at)} ${fmtTime(t.at)}`].join('\n'))
  return (
    <div>
      <div className="flex justify-end pt-[max(40px,env(safe-area-inset-top))]"><MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={() => nav(`/crypto/${t.sym.toLowerCase()}`)} /></div>
      <div className="mt-6"><MStatusGlyph tone="green"><CircleCheck className="size-10" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[24px] font-bold">{t.side === 'buy' ? 'Purchase complete' : 'Sale complete'}</h2>
      <p className="mx-auto mt-2 max-w-[320px] text-center text-sm leading-relaxed text-ink-2">{t.side === 'buy' ? `${t.qty.toFixed(dp)} ${t.sym} is in your wallet.` : `${ngn(value)} is in your NGN wallet.`}</p>
      <MDetails className="mt-6" rows={[
        [t.side === 'buy' ? 'You bought' : 'You sold', `${t.qty.toFixed(dp)} ${t.sym}`, t.side === 'buy' ? 'text-green' : ''],
        ['Price', `${ngn(t.rate * NGN_PER_USD, 0)} / ${t.sym}`],
        [t.side === 'buy' ? 'You paid' : 'You received', ngn(value), t.side === 'sell' ? 'text-green' : ''],
        ['Filled', `${fmtDate(t.at)}, ${fmtTime(t.at)}`],
        ['Order ID', t.id, 'font-mono'],
      ]} />
      <MBottomAction className="flex-col">
        <div className="flex w-full flex-col gap-2.5 [&>button]:flex-none">
          <button type="button" className={mBtn.gold} onClick={() => nav('/wallet')}><Wallet className="size-[18px]" />View wallet</button>
          <button type="button" className={mBtn.ghost} onClick={dl}><Download className="size-[18px]" />Download receipt</button>
        </div>
      </MBottomAction>
      <div aria-hidden className="h-16" />
    </div>
  )
}

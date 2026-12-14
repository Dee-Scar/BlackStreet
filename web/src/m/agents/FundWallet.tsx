import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Banknote, CircleCheck, Hash, Info, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MBottomAction, MHeader, MSheet, MSwitch } from '@/components/mobile'
import { agentById, USD_RATE } from '@/data/agents'
import { cn, formatInputAmount, ngn, parseAmount, sleep } from '@/lib/utils'
import { MDetails, mBtn } from '@/m/p2p/shared'

const ABBR: Record<string, [string, string]> = { Exness: ['EX', 'Exness'], Deriv: ['DV', 'Deriv'], JustMarkets: ['JM', 'JustMkts'], Bybit: ['BY', 'Bybit'], Alipay: ['AP', 'Alipay'], XM: ['XM', 'XM'], OctaFX: ['OC', 'OctaFX'] }
const isWd = (name: string) => /withdraw/i.test(name)

export default function MFundWallet() {
  const { id = '', serviceId = '' } = useParams()
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const create = useApp((s) => s.createAgentRequest)
  const a = agentById(id)
  const initial = a?.services.find((s) => s.id === serviceId) ?? a?.services[0]
  const [svcId, setSvcId] = useState(initial?.id ?? '')
  const [account, setAccount] = useState('')
  const [verified, setVerified] = useState<'no' | 'checking' | 'yes'>('no')
  const [amount, setAmount] = useState('1,612,500')
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  useTitle('Fund wallet')

  useEffect(() => {
    setVerified('no')
    if (account.replace(/\D/g, '').length < 6) return
    setVerified('checking')
    const t = setTimeout(() => setVerified('yes'), 700)
    return () => clearTimeout(t)
  }, [account, svcId])

  if (!a || !initial) return <Navigate to="/agents" replace />
  const s = a.services.find((x) => x.id === svcId) ?? initial
  const mode = isWd(s.name) ? 'withdraw' : 'fund'
  const plats = [...new Set([...a.platforms, ...a.services.map((x) => x.platform)])]
  const pickPlat = (p: string, md = mode) => {
    const next = a.services.find((x) => x.platform === p && isWd(x.name) === (md === 'withdraw') && x.status !== 'unavailable') ?? a.services.find((x) => x.platform === p && x.status !== 'unavailable')
    if (!next) { toast(`${a.name.split(' ')[0]} can't take ${p} right now`); return }
    setSvcId(next.id); setMore(false)
  }
  const pickMode = (md: 'fund' | 'withdraw') => {
    const next = a.services.find((x) => isWd(x.name) === (md === 'withdraw') && x.status !== 'unavailable')
    if (!next) { toast(md === 'withdraw' ? `${a.name.split(' ')[0]} doesn't handle withdrawals` : 'No funding services available'); return }
    setSvcId(next.id)
  }
  const amt = parseAmount(amount)
  const fee = Math.round(amt * s.fee) / 100
  const usd = amt > 0 ? (amt - fee) / USD_RATE : 0
  const err = !amt ? 'Enter an amount' : amt < s.min ? `Minimum is ${ngn(s.min, 0)}` : amt > s.max ? `Maximum is ${ngn(s.max, 0)}` : verified !== 'yes' ? 'Enter your account number' : ''
  const shown = plats.slice(0, 4)

  const send = async () => {
    setBusy(true)
    await sleep(900)
    const r = create({ agentId: a.id, serviceId: s.id, platform: s.platform === 'Exness' ? 'Exness — MT5' : s.platform, account: account.replace(/\D/g, ''), accountName: user.name, notes: '', ngn: amt, fee, rate: USD_RATE })
    toast.success('Request sent', { description: `${a.name} will accept it shortly.` })
    nav(`/agents/requests/${r.id}`, { replace: true })
  }

  const tile = (p: string) => {
    const [ab, label] = ABBR[p] ?? [p.slice(0, 2).toUpperCase(), p]
    const on = s.platform === p
    return (
      <button key={p} type="button" onClick={() => pickPlat(p)} className={cn('flex flex-col items-center gap-1.5 rounded-[14px] border py-2.5 transition-colors', on ? 'border-gold/70 bg-gold/[0.07]' : 'border-line bg-surface')}>
        <span className={cn('grid size-8 place-items-center rounded-[8px] text-[11px] font-bold', on ? 'bg-gold/20 text-gold' : 'bg-surface-3 text-ink-2')}>{ab}</span>
        <span className={cn('text-[11px] font-medium', on ? 'text-ink' : 'text-ink-3')}>{label}</span>
      </button>
    )
  }

  return (
    <div>
      <MHeader back title={mode === 'fund' ? 'Fund wallet' : 'Withdraw'} />
      <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
        <Avatar name={a.name} size={34} />
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{a.name}</p><p className="truncate text-xs text-ink-3">Funds {a.platforms.join(', ')} · {s.fee}%</p></div>
        <span className={cn('flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold', a.online ? 'border-green/40 bg-green/10 text-green' : 'border-line-strong text-ink-3')}><CircleCheck className="size-3.5" />{a.online ? 'Online' : 'Offline'}</span>
      </div>

      <div className="mt-3"><MSwitch options={[{ value: 'fund', label: 'Fund wallet' }, { value: 'withdraw', label: 'Withdraw' }] as const} value={mode} onChange={pickMode} /></div>

      <p className="mt-4 mb-2 text-[13px] text-ink-2">Which platform are you {mode === 'fund' ? 'funding' : 'withdrawing from'}?</p>
      <div className="grid grid-cols-5 gap-2">
        {shown.map(tile)}
        {plats.length > 4
          ? <button type="button" onClick={() => setMore(true)} className={cn('flex flex-col items-center gap-1.5 rounded-[14px] border py-2.5', shown.includes(s.platform) ? 'border-line bg-surface' : 'border-gold/70 bg-gold/[0.07]')}><span className="grid size-8 place-items-center rounded-[8px] bg-surface-3 text-[11px] font-bold text-ink-2">+{plats.length - 4}</span><span className="text-[11px] font-medium text-ink-3">More</span></button>
          : null}
      </div>

      <p className="mt-4 mb-2 text-[13px] text-ink-2">{s.platform} account number</p>
      <label className={cn('flex h-[52px] items-center gap-3 rounded-[14px] border bg-surface px-4 transition-colors focus-within:border-gold/70', verified === 'yes' ? 'border-green/50' : 'border-line')}>
        <Hash className="size-[18px] text-ink-3" />
        {s.platform === 'Exness' && <span className="text-[15px] font-semibold text-ink-2">MT5 ·</span>}
        <input inputMode="numeric" value={account} onChange={(e) => setAccount(e.target.value.replace(/[^\d ]/g, '').slice(0, 14))} placeholder="40829117" className="min-w-0 flex-1 bg-transparent font-mono text-[15px] outline-none placeholder:text-ink-3" />
        {verified === 'checking' && <Loader2 className="size-[18px] animate-spin text-ink-3" />}
        {verified === 'yes' && <CircleCheck className="size-[18px] text-green" />}
      </label>
      <AnimatePresence>{verified === 'yes' && <m.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 flex items-center gap-1.5 text-xs font-medium text-green"><CircleCheck className="size-3.5" />Account verified · {user.name}</m.p>}</AnimatePresence>

      <p className="mt-4 mb-2 text-[13px] text-ink-2">{mode === 'fund' ? 'Amount to send' : 'Amount to receive'}</p>
      <label className="flex h-[52px] items-center gap-3 rounded-[14px] border border-gold/60 bg-surface px-4">
        <Banknote className="size-[18px] text-ink-3" /><span className="font-semibold">₦</span>
        <input inputMode="decimal" value={amount} onChange={(e) => setAmount(formatInputAmount(e.target.value))} className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold outline-none num" />
      </label>

      <MDetails className="mt-3" rows={[
        [mode === 'fund' ? 'You send' : 'You receive', ngn(amt)],
        ['Rate', `${ngn(USD_RATE)} / $1`, 'font-mono'],
        [`Agent fee (${s.fee}%)`, ngn(fee)],
        [<span key="l" className="font-semibold text-ink">{mode === 'fund' ? `Est. credited to ${s.platform}` : `You withdraw from ${s.platform}`}</span>, <span key="v" className="font-display text-[17px] font-bold text-gold">${(mode === 'fund' ? usd : (amt + fee) / USD_RATE).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>],
      ]} />
      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-blue/30 bg-blue/[0.08] p-3.5 text-xs leading-relaxed text-blue"><Info className="size-4 shrink-0" />Introduction only. You settle directly with the agent — BlackStreet never holds your funds.</div>
      {err && amt > 0 && verified === 'yes' && <p className="mt-2 text-center text-xs text-red">{err}</p>}

      <MBottomAction>
        <button type="button" disabled={!!err || busy} className={mBtn.gold} onClick={send}>{busy ? <Loader2 className="size-[18px] animate-spin" /> : <Send className="size-[18px]" />}{busy ? 'Sending…' : err === 'Enter your account number' ? 'Enter account number' : 'Send request to agent'}</button>
      </MBottomAction>

      <MSheet open={more} onClose={() => setMore(false)} title="All platforms">
        <div className="grid grid-cols-4 gap-2">{plats.map(tile)}</div>
      </MSheet>
    </div>
  )
}

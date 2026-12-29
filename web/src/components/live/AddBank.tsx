import { useEffect, useMemo, useState } from 'react'
import { CircleCheck, Landmark, Loader2, Search, Hash, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { SPARK } from '@/lib/env'
import { SparkNote, SPARK_PAY } from './SparkNote'
import { cn } from '@/lib/utils'
import { liveErr } from '@/lib/liveMoney'

type Bank = { name: string; code: string }
let cache: Bank[] | null = null

/**
 * Live "add bank account": pick a bank, type the 10-digit NUBAN, the account
 * name is resolved by Paystack, and the server saves it as a payout recipient.
 */
type AddBankProps = { onDone?: (id: string) => void; onCancel?: () => void; className?: string }

export function LiveAddBank(p: AddBankProps) {
  if (SPARK) return <div className={p.className}><SparkNote title="Payout accounts" text={SPARK_PAY} onClose={p.onCancel} /></div>
  return <AddBankForm {...p} />
}

function AddBankForm({ onDone, onCancel, className }: AddBankProps) {
  const [banks, setBanks] = useState<Bank[]>(cache ?? [])
  const [bank, setBank] = useState<Bank | null>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [acct, setAcct] = useState('')
  const [name, setName] = useState('')
  const [resolving, setResolving] = useState(false)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (cache) return
    void import('@/lib/api').then(({ walletApi }) => walletApi.listBanks({})).then((r) => { cache = r.banks; setBanks(r.banks) })
      .catch(async (e) => setErr(await liveErr(e)))
  }, [])

  useEffect(() => {
    setName(''); setErr('')
    if (!bank || acct.length !== 10) return
    let off = false
    setResolving(true)
    void import('@/lib/api').then(({ walletApi }) => walletApi.resolveBank({ accountNumber: acct, bankCode: bank.code }))
      .then((r) => { if (!off) setName(r.accountName) })
      .catch(async (e) => { if (!off) setErr(await liveErr(e)) })
      .finally(() => { if (!off) setResolving(false) })
    return () => { off = true }
  }, [bank, acct])

  const list = useMemo(() => { const t = q.trim().toLowerCase(); return banks.filter((b) => !t || b.name.toLowerCase().includes(t)).slice(0, 60) }, [banks, q])

  const save = async () => {
    if (!bank || !name) return
    setSaving(true)
    try {
      const { walletApi } = await import('@/lib/api')
      const r = await walletApi.addBank({ accountNumber: acct, bankCode: bank.code, bankName: bank.name })
      toast.success('Bank account added', { description: `${bank.name} ••••${acct.slice(-4)} · ${r.accountName}` })
      onDone?.(r.id)
    } catch (e) {
      setErr(await liveErr(e))
    } finally { setSaving(false) }
  }

  return (
    <div className={cn('space-y-4', className)}>
      <div className="relative">
        <span className="mb-2 block text-[13px] text-ink-2">Bank</span>
        <button type="button" onClick={() => setOpen(!open)} className="flex h-12 w-full items-center gap-3 rounded-[14px] border border-line-strong bg-surface px-3.5 text-left">
          <Landmark className="size-[18px] text-ink-3" />
          <span className={cn('flex-1 truncate text-[15px]', !bank && 'text-ink-3')}>{bank?.name ?? (banks.length ? 'Choose your bank' : 'Loading banks…')}</span>
          <ChevronDown className={cn('size-4 text-ink-3 transition-transform', open && 'rotate-180')} />
        </button>
        {open && (
          <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-[14px] border border-line-strong bg-surface-2 shadow-2xl">
            <label className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
              <Search className="size-4 text-ink-3" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search banks" className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink-3" />
            </label>
            <div className="max-h-[240px] overflow-y-auto overscroll-contain py-1">
              {list.map((b) => (
                <button key={b.code + b.name} type="button" onClick={() => { setBank(b); setOpen(false); setQ('') }}
                  className={cn('block w-full px-3.5 py-2.5 text-left text-[14px] hover:bg-surface-3', bank?.code === b.code && 'text-gold')}>{b.name}</button>
              ))}
              {!list.length && <p className="px-3.5 py-3 text-[13px] text-ink-3">No bank matches “{q}”.</p>}
            </div>
          </div>
        )}
      </div>

      <label className="block">
        <span className="mb-2 block text-[13px] text-ink-2">Account number</span>
        <span className="flex h-12 items-center gap-3 rounded-[14px] border border-line-strong bg-surface px-3.5 focus-within:border-gold">
          <Hash className="size-[18px] text-ink-3" />
          <input inputMode="numeric" maxLength={10} value={acct} onChange={(e) => setAcct(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit NUBAN"
            className="min-w-0 flex-1 bg-transparent font-mono text-[16px] tracking-wider outline-none placeholder:font-sans placeholder:tracking-normal placeholder:text-ink-3" />
          {resolving && <Loader2 className="size-4 animate-spin text-ink-3" />}
        </span>
      </label>

      {name && (
        <div className="flex items-center gap-3 rounded-[14px] border border-green/30 bg-green/10 px-3.5 py-3">
          <CircleCheck className="size-[18px] shrink-0 text-green" />
          <span className="min-w-0"><span className="block truncate text-[13px] font-bold text-green">{name}</span><span className="block text-[12px] text-green/80">Verified with {bank?.name}</span></span>
        </div>
      )}
      {err && <p className="text-[13px] text-red">{err}</p>}
      <p className="text-[12px] text-ink-3">Withdrawals only go to accounts in your own name.</p>

      <div className={cn('grid gap-2.5', onCancel ? 'grid-cols-2' : 'grid-cols-1')}>
        {onCancel && <button type="button" onClick={onCancel} className="h-12 rounded-[14px] border border-line-strong font-semibold">Cancel</button>}
        <button type="button" disabled={!name || saving} onClick={save}
          className="flex h-12 items-center justify-center gap-2 rounded-[14px] bg-gold font-semibold text-on-gold disabled:opacity-40">
          {saving && <Loader2 className="size-4 animate-spin" />}Save account
        </button>
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowLeft, CheckCheck, FileCheck2, Lock, Paperclip, PenLine, Search, SendHorizonal, ShieldCheck, ShieldAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar } from '@/components/ui'
import { MHeader, MSheet } from '@/components/mobile'
import { threads, useChat, type Thread } from '@/data/messages'
import { fxMerchantById } from '@/data/markets'
import { agentById, agents } from '@/data/agents'
import { sellerById, sellers } from '@/data/p2p'
import { BMark } from '@/components/brand'
import { cn } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { liveAttach, useChatLive, useLiveInbox } from '@/store/liveChat'
import { LiveNewChat } from '@/components/live/NewChat'

// LIVE is fixed at build time, so swapping the hook never changes hook order
const useChatSrc = LIVE ? useChatLive : useChat

function adHoc(id: string): Thread | undefined {
  const a = agentById(id)
  if (a) return { id, name: a.name, kind: 'Agents', verified: true, online: a.online, preview: 'Start the conversation', when: 'now', unread: 0, tag: 'Agent', tagTone: 'neutral', messages: [{ id: 's', from: 'system', text: `You are now chatting with ${a.name}. Keep every agreement in this chat.`, at: '' }] }
  const s = sellerById(id)
  if (s) return { id, name: s.name, kind: 'Orders', verified: s.verified, online: true, preview: 'Start the conversation', when: 'now', unread: 0, tag: 'Merchant', tagTone: 'neutral', messages: [{ id: 's', from: 'system', text: `You are now chatting with ${s.name}. Trades still go through P2P escrow.`, at: '' }] }
  const f = fxMerchantById(id)
  if (f) return { id, name: f.name, kind: 'Orders', verified: f.verified, online: f.status !== 'offline', preview: 'Start the conversation', when: 'now', unread: 0, tag: 'FX merchant', tagTone: 'neutral', messages: [{ id: 's', from: 'system', text: `You are now chatting with ${f.name}. Every exchange still goes through FX escrow.`, at: '' }] }
}

type F = 'All' | 'Orders' | 'Agents' | 'Support'

export default function MMessages() {
  const [sp, setSp] = useSearchParams()
  const t = sp.get('t')
  const { extra } = useChatSrc()
  const liveAll = LIVE ? useLiveInbox(t).all : null // eslint-disable-line react-hooks/rules-of-hooks
  const all = useMemo(() => {
    if (liveAll) return liveAll
    const ids = Object.keys(extra).filter((k) => !threads.some((x) => x.id === k))
    return [...threads, ...(ids.map(adHoc).filter(Boolean) as Thread[])]
  }, [extra, liveAll])
  const active = t ? all.find((x) => x.id === t) ?? (LIVE ? undefined : adHoc(t)) : undefined
  if (active) return <ThreadView t={active} onBack={() => setSp({})} />
  return <Inbox all={all} open={(id) => setSp({ t: id })} />
}

function Inbox({ all, open }: { all: Thread[]; open: (id: string) => void }) {
  const { extra, read } = useChatSrc()
  const [f, setF] = useState<F>('All')
  const [q, setQ] = useState('')
  const [compose, setCompose] = useState(false)
  useTitle('Messages')
  const unread = (x: Thread) => (read[x.id] ? 0 : x.unread)
  const last = (x: Thread) => { const e = extra[x.id]; return e?.length ? e[e.length - 1]!.text : x.preview }
  const list = all.filter((x) => (f === 'All' || x.kind === f) && (!q.trim() || x.name.toLowerCase().includes(q.toLowerCase()) || last(x).toLowerCase().includes(q.toLowerCase())))
  const people = [...sellers.map((s) => ({ id: s.id, name: s.name, sub: 'P2P merchant' })), ...agents.slice(0, 5).map((a) => ({ id: a.id, name: a.name, sub: 'Payment agent' }))]

  return (
    <div>
      <MHeader title="Messages" right={<button type="button" aria-label="New message" onClick={() => setCompose(true)} className="grid size-10 place-items-center rounded-full bg-gold text-on-gold active:scale-95"><PenLine className="size-[18px]" /></button>} />
      <label className="flex h-12 items-center gap-3 rounded-full border border-line bg-surface px-4 focus-within:border-gold/60">
        <Search className="size-[18px] text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
        {q && <button type="button" aria-label="Clear" onClick={() => setQ('')}><X className="size-4 text-ink-3" /></button>}
      </label>
      <div className="mt-3 flex gap-2">
        {(['All', 'Orders', 'Agents', 'Support'] as const).map((k) => <button key={k} type="button" onClick={() => setF(k)} className={cn('h-8 rounded-full border px-3.5 text-[13px] font-medium', f === k ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>{k}</button>)}
      </div>
      <ul className="mt-2">
        {list.map((x, i) => {
          const u = unread(x)
          return (
            <li key={x.id} className={cn(i > 0 && 'border-t border-line')}>
              <button type="button" onClick={() => open(x.id)} className="flex w-full items-center gap-3 py-3.5 text-left active:bg-surface/50">
                <Avatar name={x.kind === 'Support' ? 'MOD' : x.name} src={x.avatar} size={44} />
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate text-[15px]', u ? 'font-bold' : 'font-semibold')}>{x.name}</span>
                  <span className={cn('block truncate text-[13px]', u ? 'text-ink-2' : 'text-ink-3')}>{last(x)}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="flex items-center gap-1.5 text-xs text-ink-3">{x.online && <span className="size-1.5 rounded-full bg-green" />}{x.when}</span>
                  {u ? <span className="grid size-5 place-items-center rounded-full bg-gold text-[11px] font-bold text-on-gold">{u}</span> : <CheckCheck className="size-4 text-ink-3" />}
                </span>
              </button>
            </li>
          )
        })}
        {list.length === 0 && <p className="py-12 text-center text-sm text-ink-3">No conversations.</p>}
      </ul>
      <MSheet open={compose} onClose={() => setCompose(false)} title="New message">
        {LIVE ? <LiveNewChat onPick={(uid) => { setCompose(false); open(uid) }} /> : <div className="max-h-[55dvh] space-y-1 overflow-y-auto">
          {people.map((p) => (
            <button key={p.id} type="button" onClick={() => { setCompose(false); open(p.id) }} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-2.5 text-left active:bg-surface-2">
              <Avatar name={p.name} size={36} /><span className="flex-1"><span className="block text-sm font-semibold">{p.name}</span><span className="block text-xs text-ink-3">{p.sub}</span></span>
            </button>
          ))}
        </div>}
      </MSheet>
    </div>
  )
}

function ThreadView({ t, onBack }: { t: Thread; onBack: () => void }) {
  const nav = useNavigate()
  const { extra, typing, send, open } = useChatSrc()
  const [text, setText] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLDivElement>(null)
  useTitle(t.name)
  useEffect(() => { open(t.id) }, [t.id]) // eslint-disable-line
  const msgs = [...t.messages, ...(extra[t.id] ?? [])]
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs.length, typing])
  const submit = () => { const v = text.trim(); if (!v) return; send(t.id, v); setText('') }
  const isTyping = typing === t.id

  return (
    <div className="flex min-h-[calc(100dvh-24px)] flex-col">
      <header className="sticky top-0 z-30 -mx-5 border-b border-line bg-bg/90 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-5 pt-[max(10px,env(safe-area-inset-top))] pb-2.5">
          <button type="button" aria-label="Back" onClick={onBack} className="-ml-1 grid size-9 place-items-center rounded-full active:bg-surface-2"><ArrowLeft className="size-[22px]" /></button>
          <Avatar name={t.kind === 'Support' ? 'MOD' : t.name} src={t.avatar} size={38} />
          <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-semibold">{t.name}</p><p className={cn('text-xs', t.online ? 'text-green' : 'text-ink-3')}>{isTyping ? 'typing…' : t.online ? 'Online' : LIVE ? t.tag : 'Last seen recently'}</p></div>
          {t.verified && <ShieldCheck className="size-5 text-gold" aria-label="Verified" />}
          <BMark size={26} className="rounded-[7px]" />
        </div>
        {t.order && (
          <button type="button" onClick={() => nav(t.order!.to)} className="flex w-full items-center gap-3 border-t border-line bg-gold/[0.05] px-5 py-2.5 text-left">
            <Lock className="size-4 shrink-0 text-gold" />
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{t.order.title}</span><span className="block truncate text-[11px] text-gold/80">{t.order.ref}</span></span>
            <span className="text-[13px] font-semibold text-gold">View</span>
          </button>
        )}
      </header>

      <div className="flex-1 space-y-2.5 py-4">
        <p className="text-center text-[11px] font-semibold tracking-[0.12em] text-ink-3">TODAY</p>
        <AnimatePresence initial={false}>
          {msgs.map((x) => x.from === 'system'
            ? <m.p key={x.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto max-w-[300px] rounded-full bg-surface px-3 py-1.5 text-center text-[11px] text-ink-3">{x.text}</m.p>
            : (
              <m.div key={x.id} initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn('flex', x.from === 'me' && 'justify-end')}>
                {x.text.startsWith('📎') ? (
                  <a href={x.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-[16px] border border-line bg-surface px-3.5 py-3">
                    <span className="grid size-9 place-items-center rounded-[9px] bg-green/15 text-green"><FileCheck2 className="size-4" /></span>
                    <div><p className="text-sm font-semibold">{x.text.slice(2).trim()}</p><p className="text-[11px] text-ink-3">Attachment · {x.at}</p></div>
                  </a>
                ) : (
                  <div className={cn('max-w-[80%] rounded-[18px] px-3.5 py-2.5', x.from === 'me' ? 'rounded-br-[6px] bg-gold text-on-gold' : 'rounded-bl-[6px] bg-surface-2')}>
                    <p className="text-[14px] leading-relaxed">{x.text}</p>
                    <p className={cn('mt-1 text-right font-mono text-[10px]', x.from === 'me' ? 'text-on-gold/60' : 'text-ink-3')}>{x.at}</p>
                  </div>
                )}
              </m.div>
            ))}
          {isTyping && (
            <m.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex w-16 items-center justify-center gap-1 rounded-[18px] rounded-bl-[6px] bg-surface-2 py-3.5">
              {[0, 1, 2].map((i) => <m.span key={i} className="size-1.5 rounded-full bg-ink-3" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} />)}
            </m.div>
          )}
        </AnimatePresence>
        <div ref={end} />
      </div>

      <div className="sticky bottom-0 -mx-5 bg-bg/95 px-5 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <p className="mb-2.5 flex items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-2 text-[11px] text-ink-3"><ShieldAlert className="size-3.5 shrink-0" />Keep the trade on BlackStreet. Off-platform deals aren’t protected.</p>
        <form onSubmit={(e) => { e.preventDefault(); submit() }} className="flex items-center gap-2.5">
          <input ref={file} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (LIVE) void liveAttach(t.id, f); else { send(t.id, `📎 ${f.name}`); toast.success('Attachment sent') } e.target.value = '' } }} />
          <button type="button" aria-label="Attach" onClick={() => file.current?.click()} className="grid size-10 shrink-0 place-items-center text-ink-3"><Paperclip className="size-5" /></button>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${t.name}…`} className="h-11 min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-sm outline-none placeholder:text-ink-3 focus:border-gold/60" />
          <button type="submit" aria-label="Send" disabled={!text.trim()} className="grid size-11 shrink-0 place-items-center rounded-full bg-gold text-on-gold transition-opacity disabled:opacity-40"><SendHorizonal className="size-[18px]" /></button>
        </form>
      </div>
    </div>
  )
}

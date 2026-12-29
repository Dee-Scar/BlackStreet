import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { SquarePen, Search, Flag, MoreVertical, ShieldCheck, Paperclip, SendHorizonal, CheckCircle2, MessagesSquare, BellOff, Trash2 } from "lucide-react"
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { Avatar, Button, Modal, Verified } from '@/components/ui'
import { threads, useChat, type Thread } from '@/data/messages'
import { fxMerchantById } from '@/data/markets'
import { agentById } from '@/data/agents'
import { sellerById } from '@/data/p2p'
import { cn } from '@/lib/utils'
import { LIVE } from '@/lib/env'
import { liveAttach, useChatLive, useLiveInbox } from '@/store/liveChat'
import { LiveNewChat } from '@/components/live/NewChat'

type Filter = 'All' | 'Orders' | 'Agents' | 'Support'
const dot: Record<string, string> = { green: 'bg-green', amber: 'bg-amber', blue: 'bg-blue', neutral: 'bg-ink-3' }

/** Build a thread on the fly for people with no history yet (agents, merchants) */
function adHoc(id: string): Thread | undefined {
  const a = agentById(id)
  if (a) return { id, name: a.name, kind: 'Agents', verified: true, online: a.online, preview: 'Start the conversation', when: 'now', unread: 0, tag: 'Agent', tagTone: 'neutral', messages: [{ id: 's', from: 'system', text: `You are now chatting with ${a.name}. Keep every agreement in this chat.`, at: '' }] }
  const s = sellerById(id)
  if (s) return { id, name: s.name, kind: 'Orders', verified: s.verified, online: true, preview: 'Start the conversation', when: 'now', unread: 0, tag: 'Merchant', tagTone: 'neutral', messages: [{ id: 's', from: 'system', text: `You are now chatting with ${s.name}. Trades still go through P2P escrow.`, at: '' }] }
  const f = fxMerchantById(id)
  if (f) return { id, name: f.name, kind: 'Orders', verified: f.verified, online: f.status !== 'offline', preview: 'Start the conversation', when: 'now', unread: 0, tag: 'FX merchant', tagTone: 'neutral', messages: [{ id: 's', from: 'system', text: `You are now chatting with ${f.name}. Every exchange still goes through FX escrow.`, at: '' }] }
}

export default function Messages() {
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  // LIVE is fixed at build time, so the hook order never changes
  const { extra, read, typing, send, open } = LIVE ? useChatLive() : useChat() // eslint-disable-line react-hooks/rules-of-hooks
  const liveAll = LIVE ? useLiveInbox(sp.get('t')).all : null // eslint-disable-line react-hooks/rules-of-hooks
  const [filter, setFilter] = useState<Filter>('All')
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [compose, setCompose] = useState(false)
  const [muted, setMuted] = useState<string[]>([])
  const [hidden, setHidden] = useState<string[]>([])
  const scroller = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const all = useMemo(() => {
    if (liveAll) return liveAll.filter((x) => !hidden.includes(x.id))
    const t = sp.get('t')
    const extraT = t && !threads.some((x) => x.id === t) ? adHoc(t) : undefined
    return [...(extraT ? [extraT] : []), ...threads, ...Object.keys(extra).filter((k) => !threads.some((x) => x.id === k) && k !== extraT?.id).map(adHoc).filter(Boolean) as Thread[]].filter((x) => !hidden.includes(x.id))
  }, [sp, extra, hidden, liveAll])
  const unread = (t: Thread) => (read[t.id] ? 0 : t.unread)
  const totalUnread = all.reduce((a, t) => a + unread(t), 0)
  useTitle('Messages', totalUnread ? `${totalUnread} unread` : 'All caught up')
  const activeId = sp.get('t') ?? all[0]?.id
  const active = all.find((t) => t.id === activeId) ?? all[0]
  const list = all.filter((t) => (filter === 'All' || t.kind === filter) && (!q || (t.name + t.preview).toLowerCase().includes(q.toLowerCase())))
  const msgs = active ? [...active.messages, ...(extra[active.id] ?? [])] : []
  const last = (t: Thread) => { const e = extra[t.id]; return e?.length ? e[e.length - 1]!.text : t.preview }

  useEffect(() => { if (active) open(active.id) }, [active?.id]) // eslint-disable-line
  useEffect(() => { scroller.current?.scrollTo({ top: 1e6, behavior: 'smooth' }) }, [msgs.length, typing, active?.id])
  const pick = (id: string) => setSp({ t: id }, { replace: true })
  const submit = () => { if (!text.trim() || !active) return; send(active.id, text.trim()); setText('') }

  return (
    <div className="grid h-[calc(100vh/var(--z,1)-76px-56px)] min-h-[560px] grid-cols-[380px_minmax(0,1fr)] gap-5">
      <section className="card flex flex-col overflow-hidden">
        <div className="p-4 pb-3">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Conversations</h2><button onClick={() => setCompose(true)} aria-label="New message" className="text-gold hover:text-[#e8c27c]"><SquarePen className="size-4" /></button></div>
          <div className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 focus-within:border-gold"><Search className="size-4 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" /></div>
          <div className="mt-3 flex gap-1">{(['All', 'Orders', 'Agents', 'Support'] as Filter[]).map((f) => <button key={f} onClick={() => setFilter(f)} className={cn('relative rounded-[8px] px-3 py-1.5 text-[13px]', filter === f ? 'text-ink' : 'text-ink-3 hover:text-ink')}>{filter === f && <m.span layoutId="msgfilter" className="absolute inset-0 rounded-[8px] bg-surface-3" />}<span className="relative">{f}</span></button>)}</div>
        </div>
        <div className="flex-1 overflow-y-auto border-t border-line">
          {list.length === 0 && <p className="px-6 py-10 text-center text-sm text-ink-3">No conversations found.</p>}
          {list.map((t) => (
            <button key={t.id} onClick={() => pick(t.id)} className={cn('relative flex w-full gap-3 border-b border-line px-4 py-3.5 text-left transition-colors', active?.id === t.id ? 'bg-surface-2' : 'hover:bg-surface-2/60')}>
              {active?.id === t.id && <m.span layoutId="activethread" className="absolute inset-y-0 left-0 w-0.5 bg-gold" />}
              <Avatar name={t.name} src={t.avatar} size={40} online={t.online} />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2"><p className="truncate text-sm font-semibold">{t.name}</p><span className="shrink-0 text-[11px] text-ink-3">{extra[t.id]?.length ? 'now' : t.when}</span></div>
                <p className={cn('truncate text-[13px]', unread(t) ? 'text-ink' : 'text-ink-3')}>{last(t)}</p>
                <div className="mt-1 flex items-center justify-between"><span className="flex items-center gap-1.5 font-mono text-[10px] text-ink-3"><span className={cn('size-1.5 rounded-full', dot[t.tagTone])} />{t.tag}</span>{muted.includes(t.id) ? <BellOff className="size-3 text-ink-3" /> : unread(t) > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-on-gold">{unread(t)}</span>}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {active ? (
        <section className="card flex flex-col overflow-hidden">
          <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
            <Avatar name={active.name} src={active.avatar} size={40} online={active.online} />
            <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-display font-semibold">{active.name}{active.verified && <Verified />}</p><p className={cn('text-xs', active.online ? 'text-green' : 'text-ink-3')}>{typing === active.id ? 'typing…' : active.online ? 'online · replies in ~2 min' : LIVE ? active.tag : 'offline'}</p></div>
            <button onClick={() => toast.success('Conversation reported', { description: 'Our trust team will review it.' })} aria-label="Report" className="rounded-md p-2 text-ink-3 hover:bg-surface-3 hover:text-ink"><Flag className="size-4" /></button>
            <div className="relative">
              <button onClick={() => setMenu((v) => !v)} onBlur={() => setTimeout(() => setMenu(false), 150)} aria-label="More" className="rounded-md p-2 text-ink-3 hover:bg-surface-3 hover:text-ink"><MoreVertical className="size-4" /></button>
              <AnimatePresence>{menu && (
                <m.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute top-full right-0 z-30 mt-1 w-48 overflow-hidden rounded-[12px] border border-line-strong bg-surface-2 py-1 shadow-2xl">
                  <button onMouseDown={() => setMuted((x) => (x.includes(active.id) ? x.filter((y) => y !== active.id) : [...x, active.id]))} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm hover:bg-surface-3"><BellOff className="size-4" />{muted.includes(active.id) ? 'Unmute' : 'Mute'}</button>
                  <button onMouseDown={() => { setHidden((x) => [...x, active.id]); setSp({}, { replace: true }); toast('Conversation archived') }} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red hover:bg-surface-3"><Trash2 className="size-4" />Archive</button>
                </m.div>
              )}</AnimatePresence>
            </div>
          </header>
          {active.order && (
            <div className="flex items-center gap-3 border-b border-line bg-surface-2/50 px-5 py-3">
              <span className="grid size-9 place-items-center rounded-[8px] bg-gold-soft text-gold"><ShieldCheck className="size-4" /></span>
              <div className="flex-1"><p className="text-sm font-semibold">{active.order.title}</p><p className="font-mono text-[11px] text-ink-3">{active.order.ref}</p></div>
              <Button variant="outline" onClick={() => nav(active.order!.to)}>View order</Button>
            </div>
          )}
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
            <AnimatePresence initial={false}>
              {msgs.map((x) => x.from === 'system' ? (
                <m.p key={x.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mx-auto flex w-fit items-center gap-2 rounded-full bg-green-soft px-3.5 py-1.5 text-xs text-green"><CheckCircle2 className="size-3.5" />{x.text}</m.p>
              ) : (
                <m.div key={x.id} layout initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn('max-w-[62%] rounded-[12px] px-4 py-3 text-sm', x.from === 'me' ? 'ml-auto bg-gold text-on-gold' : 'border border-line bg-surface-2')}>
                  {x.url ? <a href={x.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{x.text}</a> : x.text}<p className={cn('mt-1.5 text-right font-mono text-[10px]', x.from === 'me' ? 'text-on-gold/60' : 'text-ink-3')}>{x.at}</p>
                </m.div>
              ))}
            </AnimatePresence>
            {typing === active.id && <m.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex w-16 gap-1 rounded-[12px] border border-line bg-surface-2 px-4 py-3.5">{[0, 1, 2].map((i) => <m.span key={i} className="size-1.5 rounded-full bg-ink-3" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }} />)}</m.div>}
          </div>
          <div className="flex gap-3 border-t border-line p-4">
            <div className="flex flex-1 items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-4 focus-within:border-gold">
              <input ref={fileRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (LIVE) void liveAttach(active.id, f); else send(active.id, `📎 ${f.name}`); e.target.value = '' } }} />
              <button onClick={() => fileRef.current?.click()} aria-label="Attach"><Paperclip className="size-4 text-ink-3 hover:text-ink" /></button>
              <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} placeholder="Write a message…" className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
            </div>
            <Button size="icon" className="size-11" onClick={submit} disabled={!text.trim()} aria-label="Send"><SendHorizonal className="size-4" /></Button>
          </div>
        </section>
      ) : (
        <section className="card grid place-items-center text-center"><div><MessagesSquare className="mx-auto size-10 text-ink-3" /><p className="mt-3 font-display font-semibold">No conversation selected</p></div></section>
      )}

      <Modal open={compose} onClose={() => setCompose(false)} width={460}>
        <div className="flex items-center justify-between"><h3 className="font-display text-xl font-bold">New message</h3></div>
        <p className="mt-1 text-sm text-ink-2">{LIVE ? 'Start a private chat with any BlackStreet member.' : 'Start a chat with a merchant or payment agent.'}</p>
        {LIVE ? <div className="mt-4"><LiveNewChat onPick={(uid) => { setCompose(false); setHidden((x) => x.filter((y) => y !== uid)); pick(uid) }} /></div> : <div className="mt-4 max-h-[340px] space-y-1 overflow-y-auto">
          {['kwame', 'ngozi', 'grace', 'nkem', 'adaeze', 'yemi'].map((id) => { const p = agentById(id) ?? sellerById(id)!; return (
            <button key={id} onClick={() => { setCompose(false); setHidden((x) => x.filter((y) => y !== id)); pick(id) }} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left hover:bg-surface-2"><Avatar name={p.name} size={34} /><div className="flex-1"><p className="text-sm font-semibold">{p.name}</p><p className="text-[11px] text-ink-3">{agentById(id) ? 'Payment agent' : 'P2P merchant'}</p></div></button>
          ) })}
        </div>}
      </Modal>
    </div>
  )
}

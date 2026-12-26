import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { ArrowRight, Check, ChevronDown, Hand, Lock, MessageCircle, Mic, MicOff, PhoneOff, SearchX, SendHorizonal, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MBottomAction, MHeader, MIconBtn, MSheet } from '@/components/mobile'
import { roomById } from '@/data/social'
import { cn, ngn } from '@/lib/utils'
import { MStatusGlyph, mBtn } from '@/m/p2p/shared'
import { MJoinSheet } from './shared'

const SPEAKERS = [
  { n: 'Kola_Assets', role: 'Host', mic: true }, { n: 'MoniVault', role: 'Speaker', mic: true }, { n: 'Zainab_T', role: 'Speaker', mic: false },
  { n: 'Bayo_A', role: 'Speaker', mic: false }, { n: 'NovaMoni', role: 'Speaker', mic: true }, { n: 'Ifeanyi_E', role: 'Speaker', mic: false },
]
const CHAT = [['Chidi FX', '₦50k minimum, ₦5m max per order. All escrowed.'], ['Blessing I.', 'Does escrow cover bank transfer delays?'], ['BlackStreet', 'Yes — escrow holds until you confirm receipt.']]
const share = async () => { try { await navigator.share?.({ title: document.title, url: location.href }) } catch { /* dismissed */ } }

export default function MLiveRoom() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const r = roomById(id)
  const joined = useApp((s) => s.joined.includes('room:' + id))
  const toggleJoin = useApp((s) => s.toggleJoin)
  const user = useApp((s) => s.user)
  const [secs, setSecs] = useState((r?.startedMin ?? 0) * 60)
  const [speaking, setSpeaking] = useState(0)
  const [hand, setHand] = useState(false)
  const [muted, setMuted] = useState(true)
  const [chat, setChat] = useState(false)
  const [msgs, setMsgs] = useState(CHAT)
  const [text, setText] = useState('')
  const [pay, setPay] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useTitle(r?.title ?? 'Live room')

  useEffect(() => { const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t) }, [])
  useEffect(() => { const t = setInterval(() => setSpeaking((s) => (s + 1 + Math.floor(Math.random() * 3)) % SPEAKERS.length), 2200); return () => clearInterval(t) }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length, chat])

  if (!r) return (
    <div>
      <MHeader back="/live" title="Live room" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">This room has ended</p></div>
    </div>
  )

  /* M36.3 · Paid / invite-only room */
  if (r.access !== 'open' && !joined) return (
    <div>
      <MHeader back="/live" title={r.group} right={<MIconBtn icon={Share2} label="Share room" className="border-0 bg-transparent" onClick={share} />} />
      <div className="mt-4"><MStatusGlyph tone="gold"><Lock className="size-9" /></MStatusGlyph></div>
      <h2 className="mt-6 text-center font-display text-[24px] font-bold">{r.access === 'invite' ? 'Invite only' : 'Members only'}</h2>
      <p className="mx-auto mt-2 max-w-[320px] text-center text-sm leading-relaxed text-ink-2">“{r.title}” is part of the {r.group} {r.access === 'invite' ? 'private desk' : 'subscription'}.</p>
      <div className="relative mt-5 overflow-hidden rounded-[16px] border border-line bg-surface p-4">
        <div className="space-y-2.5 blur-[3px] select-none" aria-hidden>{CHAT.map(([n, t]) => <p key={n} className="flex gap-2 text-sm text-ink-2"><Check className="size-4 shrink-0" />{t}</p>)}</div>
      </div>
      {r.access === 'paid' ? (
        <div className="mt-4 rounded-[16px] border border-gold/60 bg-surface p-4">
          <div className="flex items-start justify-between"><div><p className="font-semibold">Desk membership</p><p className="text-xs text-ink-3">Cancel any time</p></div><div className="text-right"><p className="font-display text-[22px] font-bold text-gold">{ngn(r.price!, 0)}</p><p className="text-[11px] text-ink-3">per month</p></div></div>
          <ul className="mt-3 space-y-2 border-t border-line pt-3 text-[13px] text-ink-2">{['Live recap rooms and replays', 'Daily rate signals before the open', 'Priority dispute support'].map((t) => <li key={t} className="flex gap-2"><Check className="size-4 shrink-0 text-gold" />{t}</li>)}</ul>
        </div>
      ) : <p className="mt-4 text-center text-sm text-ink-3">Ask a desk admin for an invite. We’ll notify you when it’s approved.</p>}
      <MBottomAction className="flex-col">
        <div className="w-full">
          <button type="button" className={cn(mBtn.gold, 'w-full flex-none')} onClick={() => (r.access === 'paid' ? setPay(true) : toast.success('Invite requested', { description: r.group }))}><ArrowRight className="size-[18px]" />{r.access === 'paid' ? `Subscribe for ${ngn(r.price!, 0)}` : 'Request an invite'}</button>
          {r.access === 'paid' && <p className="mt-2 text-center text-xs text-ink-3">Charged from your NGN wallet. Renews monthly.</p>}
        </div>
      </MBottomAction>
      {r.access === 'paid' && <MJoinSheet open={pay} onClose={() => setPay(false)} kind="room" name={r.group} price={r.price!} onJoined={() => toggleJoin('room:' + r.id)} />}
    </div>
  )

  /* M36.2 · In the room */
  const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0')
  const send = () => { const t = text.trim(); if (!t) return; setMsgs((x) => [...x, [user.name, t]]); setText('') }
  return (
    <div className="flex min-h-[calc(100dvh-24px)] flex-col pt-[max(10px,env(safe-area-inset-top))]">
      <div className="flex items-center">
        <MIconBtn icon={ChevronDown} label="Minimise" onClick={() => nav('/live')} />
        <div className="flex-1 text-center"><p className="text-xs font-semibold text-red">LIVE · {r.listeners * 4} listening</p><p className="font-mono text-xs text-ink-3">{mm}:{ss} elapsed</p></div>
        <MIconBtn icon={Share2} label="Share room" onClick={share} />
      </div>
      <h1 className="mt-4 font-display text-[21px] leading-snug font-bold">{r.title}</h1>
      <p className="mt-4 mb-3 text-[11px] font-semibold tracking-[0.12em] text-ink-3 uppercase">Speakers</p>
      <div className="grid grid-cols-3 gap-y-5">
        {SPEAKERS.map((s, i) => {
          const live = s.mic && (i === speaking || i === 0)
          return (
            <div key={s.n} className="flex flex-col items-center">
              <span className="relative">
                {live && <m.span className="absolute -inset-1 rounded-full border-2 border-gold/60" animate={{ scale: [1, 1.12, 1], opacity: [0.9, 0.4, 0.9] }} transition={{ repeat: Infinity, duration: 1.2 }} />}
                <Avatar name={s.n} size={60} className={cn(s.mic && 'ring-2 ring-gold/60')} />
              </span>
              <p className="mt-2 max-w-full truncate text-[13px] font-medium">{s.n}</p>
              <p className={cn('flex items-center gap-1 text-[11px]', s.role === 'Host' ? 'text-gold' : 'text-ink-3')}>{s.mic ? <Mic className="size-3" /> : <MicOff className="size-3" />}{s.role}</p>
            </div>
          )
        })}
        {hand && (
          <m.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center">
            <span className="relative"><Avatar name={user.name} src={user.avatar} size={60} /><span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-gold text-on-gold"><Hand className="size-3.5" /></span></span>
            <p className="mt-2 text-[13px] font-medium">You</p><p className="text-[11px] text-gold">Hand raised</p>
          </m.div>
        )}
      </div>

      <div className="mt-auto flex gap-2.5 pt-8 pb-3">
        <button type="button" onClick={() => { setHand((h) => !h); toast(hand ? 'Hand lowered' : 'Hand raised', { description: hand ? undefined : 'The host will see your request.' }) }} className={cn('flex h-12 flex-1 items-center justify-center gap-2 rounded-full border text-sm font-semibold', hand ? 'border-gold bg-gold/15 text-gold' : 'border-line-strong bg-surface')}><Hand className="size-[18px]" />{hand ? 'Lower hand' : 'Raise hand'}</button>
        <button type="button" onClick={() => setChat(true)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-line-strong bg-surface text-sm font-semibold"><MessageCircle className="size-[18px]" />Chat</button>
        {hand && <button type="button" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted((v) => !v)} className={cn('grid size-12 shrink-0 place-items-center rounded-full border', muted ? 'border-line-strong bg-surface' : 'border-green/50 bg-green/15 text-green')}>{muted ? <MicOff className="size-[18px]" /> : <Mic className="size-[18px]" />}</button>}
        <button type="button" aria-label="Leave room" onClick={() => { toast('You left the room'); nav('/live') }} className="grid size-12 shrink-0 place-items-center rounded-full bg-red/20 text-red"><PhoneOff className="size-[18px]" /></button>
      </div>

      <MSheet open={chat} onClose={() => setChat(false)} title="Room chat">
        <div className="max-h-[45dvh] space-y-3 overflow-y-auto">
          <AnimatePresence initial={false}>
            {msgs.map(([n, t], i) => (
              <m.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
                <Avatar name={n!} size={28} />
                <div><p className={cn('text-xs font-semibold', n === 'BlackStreet' ? 'text-gold' : 'text-ink-2')}>{n}</p><p className="text-sm">{t}</p></div>
              </m.div>
            ))}
          </AnimatePresence>
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send() }} className="mt-4 flex h-12 items-center gap-3 rounded-full border border-line-strong bg-surface-2 px-4">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something…" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" />
          <button type="submit" aria-label="Send" className="text-gold"><SendHorizonal className="size-[18px]" /></button>
        </form>
      </MSheet>
    </div>
  )
}

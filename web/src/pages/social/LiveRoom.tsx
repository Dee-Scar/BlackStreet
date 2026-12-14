import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { AudioLines, Mic, MicOff, Video, VideoOff, Hand, Smile, ScreenShare, PhoneOff, SendHorizonal, Lock, CircleCheck, Wallet, Radio } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, BackLink, Button, Empty, Modal } from '@/components/ui'
import { LiveDot, Shine } from '@/components/fx'
import { roomById } from '@/data/social'
import { cn, ngn } from '@/lib/utils'
import { JoinPaidModal } from './JoinModal'

type Msg = { id: string; n: string; t: string; host?: boolean; bs?: boolean; me?: boolean }
const seed: Msg[] = [
  { id: '1', n: 'Ngozi A.', t: 'Rate moved ₦8 since yesterday, is that holding?' },
  { id: '2', n: 'Chidi FX', t: 'Holding for now. Inflows slow down after the 20th usually.', host: true },
  { id: '3', n: 'Tunde B.', t: "What's your minimum order today?" },
  { id: '4', n: 'Emeka O.', t: 'Just completed with him. Released in 4 minutes.' },
  { id: '5', n: 'Chidi FX', t: '₦50k minimum, ₦5m max per order. All escrowed.', host: true },
  { id: '6', n: 'Blessing I.', t: 'Does escrow cover bank transfer delays?' },
  { id: '7', n: 'BlackStreet', t: 'Yes — escrow holds until you confirm receipt.', bs: true },
]
const chatter = ['Good point on the CBN window.', 'Anyone seeing the same spread in Abuja?', 'Thanks for the breakdown 🙏', 'Can you repeat the minimum?', 'Volume picking up now.', 'Escrow saved me last week, no joke.']
const tiles = [
  { n: 'Ngozi A.', i: 'NA', role: 'Host', bg: '#263826' }, { n: 'Chidi FX', i: 'CF', role: 'Co-host', bg: '#3a2826' },
  { n: 'Tunde B.', i: 'TB', role: 'Speaker', bg: '#2a2d3d' }, { n: 'Amaka O.', i: 'AO', role: 'Speaker', bg: '#33362a' },
]
const emojis = ['🔥', '👏', '💯', '😂', '🙏', '📈']

export default function LiveRoom() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const r = roomById(id)
  const joined = useApp((s) => s.joined.includes('room:' + id))
  const available = useApp((s) => s.wallet.available)
  const toggleJoin = useApp((s) => s.toggleJoin)
  const user = useApp((s) => s.user)
  const [msgs, setMsgs] = useState<Msg[]>(seed)
  const [text, setText] = useState('')
  const [muted, setMuted] = useState(true)
  const [cam, setCam] = useState(false)
  const [hand, setHand] = useState(false)
  const [reacts, setReacts] = useState<{ id: number; e: string; x: number }[]>([])
  const [picker, setPicker] = useState(false)
  const [speaking, setSpeaking] = useState([0, 1])
  const [mins, setMins] = useState(r?.startedMin ?? 0)
  const [pay, setPay] = useState(false)
  const [leave, setLeave] = useState(false)
  const chatRef = useRef<HTMLDivElement>(null)
  const locked = !!r && r.access !== 'open' && !joined
  useTitle(r?.group ?? 'Live room', r ? (locked ? 'Members only · room in progress' : `${r.kind} room · live · ${r.listeners} in the room`) : '')

  useEffect(() => {
    if (locked || !r) return
    const a = setInterval(() => setSpeaking([Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)]), 2200)
    const b = setInterval(() => setMsgs((x) => [...x, { id: Math.random().toString(36), n: ['Kemi A.', 'Musa K.', 'Ifeoma C.', 'Segun D.'][Math.floor(Math.random() * 4)]!, t: chatter[Math.floor(Math.random() * chatter.length)]! }].slice(-40)), 6500)
    const c = setInterval(() => setMins((v) => v + 1), 60000)
    return () => { clearInterval(a); clearInterval(b); clearInterval(c) }
  }, [locked, r])
  useEffect(() => { chatRef.current?.scrollTo({ top: 1e6, behavior: 'smooth' }) }, [msgs.length])

  if (!r) return <div className="card"><Empty icon={Radio} title="This room has ended" action={<Button to="/live">Back to live rooms</Button>} /></div>
  const react = (e: string) => { const k = Date.now(); setReacts((x) => [...x, { id: k, e, x: 20 + Math.random() * 60 }]); setTimeout(() => setReacts((x) => x.filter((y) => y.id !== k)), 2200); setPicker(false) }
  const send = () => { if (!text.trim()) return; setMsgs((x) => [...x, { id: Math.random().toString(36), n: user.first || 'You', t: text.trim(), me: true }]); setText('') }

  if (locked) return (
    <div>
      <BackLink to="/live">Back to live rooms</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_360px] gap-5">
        <div className="relative flex h-[390px] flex-col items-center justify-center overflow-hidden rounded-[16px] border border-line bg-[#1c2130] text-white">
          <div className="absolute top-14 flex gap-4 opacity-25 blur-[2px]">{tiles.slice(0, 3).map((t) => <span key={t.i} className="grid h-24 w-36 place-items-center rounded-[10px] font-display text-lg" style={{ background: t.bg }}>{t.i}</span>)}</div>
          <m.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring' }} className="relative z-10 mt-20 grid size-14 place-items-center rounded-full bg-surface-3 text-gold"><Lock className="size-6" /></m.span>
          <p className="relative z-10 mt-5 font-display text-xl font-bold">{r.access === 'invite' ? `${r.group} is invite only` : `This room is for members of ${r.group}`}</p>
          <p className="relative z-10 mt-2 max-w-md text-center text-[13px] text-ink-2">{r.listeners} members are in this room right now. {r.access === 'invite' ? 'Ask an admin for an invite to join.' : 'Paid group rooms stay private — audio, video and chat are only visible to members.'}</p>
        </div>
        <div className="rounded-[16px] border border-gold/70 bg-surface">
          <div className="flex items-center gap-3 border-b border-line p-5"><span className="grid size-12 place-items-center rounded-[12px] font-display font-bold" style={{ background: r.color }}>{r.initials}</span><div><p className="font-display font-semibold">{r.group}</p><p className="text-[11px] text-ink-3">{r.groupMembers.toLocaleString()} members · 12 rooms a week</p></div></div>
          <div className="p-5">
            {r.access === 'paid' ? (<>
              <p><span className="font-display text-[32px] font-bold">{ngn(r.price!, 0)}</span> <span className="text-sm text-ink-3">/ month</span></p>
              <p className="text-[11px] text-ink-3">Charged from your wallet · cancel any time</p>
              <p className="mt-5 mb-2.5 text-[10px] font-semibold tracking-[0.14em] text-ink-3">MEMBERSHIP INCLUDES</p>
              <ul className="space-y-2 text-[13px] text-ink-2">{['Every live audio and video room', 'Room recordings for 30 days', 'Members-only chat and rate sheets', 'Direct messages with the group admins'].map((t) => <li key={t} className="flex gap-2"><CircleCheck className="size-4 text-green" />{t}</li>)}</ul>
              <Button block size="lg" icon={Lock} className="group mt-5" onClick={() => setPay(true)}>Join group · {ngn(r.price!, 0)}<Shine /></Button>
            </>) : <Button block size="lg" onClick={() => toast.success('Invite requested')}>Request an invite</Button>}
            <Button block variant="ghost" className="mt-2 text-ink-3" to="/live">See free rooms instead</Button>
            <p className="mt-4 flex items-center gap-2 rounded-[10px] bg-surface-2 px-3 py-2.5 text-[11px] text-ink-3"><Wallet className="size-3.5" />Wallet balance {ngn(available, 0)}</p>
          </div>
        </div>
      </div>
      {r.access === 'paid' && <JoinPaidModal open={pay} onClose={() => setPay(false)} kind="room" name={r.group} price={r.price!} members={r.groupMembers} onJoined={() => toggleJoin('room:' + r.id)} />}
    </div>
  )

  return (
    <div>
      <BackLink to="/live">Back to live rooms</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_360px] gap-5">
        <div className="space-y-4">
          <div className="relative grid grid-cols-2 gap-3">
            {[...tiles.slice(0, 3), { n: user.name, i: user.name.split(' ').map((w) => w[0]).join(''), role: 'You', bg: '#2a2618' }].map((t, i) => {
              const sp = (speaking.includes(i) && i < 3) || (i === 3 && !muted)
              return (
                <m.div key={t.n} layout className={cn('relative grid h-[186px] place-items-center overflow-hidden rounded-[14px] border-2 transition-colors', sp ? 'border-green/80' : 'border-transparent', 'text-white')} style={{ background: t.bg }}>
                  <div className="absolute top-3 left-3 flex gap-2"><span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-semibold', t.role === 'Host' ? 'bg-gold text-on-gold' : 'bg-black/50 text-white/80')}>{t.role}</span>
                    {sp && <span className="flex items-center gap-1 rounded-full bg-green-soft px-2 py-0.5 text-[10px] text-green"><AudioLines className="size-3" />speaking</span>}</div>
                  {i === 3 && cam ? <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,#4a3d22,#1a160d)]" /> : null}
                  <div className="relative">
                    {sp && <m.span className="absolute inset-0 rounded-full border-2 border-green/60" animate={{ scale: [1, 1.35], opacity: [0.8, 0] }} transition={{ repeat: Infinity, duration: 1.2 }} />}
                    <span className="grid size-16 place-items-center rounded-full bg-white/10 font-display text-xl font-semibold ring-1 ring-white/15">{t.i}</span>
                  </div>
                  <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs">{(i === 3 ? muted : i === 0 && !sp) ? <MicOff className="size-3 text-red" /> : <Mic className="size-3 text-green" />}{t.n}{i === 3 && hand && ' ✋'}</span>
                </m.div>
              )
            })}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <AnimatePresence>{reacts.map((x) => <m.span key={x.id} className="absolute bottom-4 text-3xl" style={{ left: `${x.x}%` }} initial={{ y: 0, opacity: 1, scale: 0.6 }} animate={{ y: -300, opacity: 0, scale: 1.3 }} transition={{ duration: 2.1, ease: 'easeOut' }}>{x.e}</m.span>)}</AnimatePresence>
            </div>
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-2.5 text-[13px]"><span className="flex items-center gap-1.5 rounded-full bg-red px-2.5 py-0.5 text-[11px] font-bold text-white"><LiveDot className="[&>span]:bg-white" />LIVE</span><span className="font-semibold text-gold">{r.group}</span><span className="font-mono text-ink-3">· {mins} minutes in</span></p>
            <h2 className="mt-2 font-display text-[22px] font-bold">{r.title}</h2>
            <div className="mt-2 flex items-center gap-3"><div className="flex -space-x-2">{['AC', 'MK', 'IC', 'SD', 'BO'].map((n) => <Avatar key={n} name={n} size={24} className="ring-2 ring-surface" />)}</div><span className="text-xs text-ink-3">{r.listeners - 4} listening · {r.speakers} speakers on stage</span></div>
          </div>
          <div className="card flex items-center gap-2.5 p-4">
            <Button variant={muted ? 'danger' : 'secondary'} size="sm" icon={muted ? MicOff : Mic} onClick={() => { setMuted((v) => !v); toast(muted ? 'You are unmuted' : 'You are muted') }}>{muted ? 'Unmute' : 'Mute'}</Button>
            <Button variant="secondary" size="sm" icon={cam ? Video : VideoOff} onClick={() => setCam((v) => !v)}>{cam ? 'Camera on' : 'Camera'}</Button>
            <Button variant={hand ? 'primary' : 'secondary'} size="sm" icon={Hand} onClick={() => { setHand((v) => !v); if (!hand) toast('Hand raised — the host will see it') }}>{hand ? 'Lower hand' : 'Raise hand'}</Button>
            <div className="relative">
              <Button variant="secondary" size="sm" icon={Smile} onClick={() => setPicker((v) => !v)}>React</Button>
              <AnimatePresence>{picker && <m.div initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="absolute bottom-full left-0 mb-2 flex gap-1 rounded-full border border-line-strong bg-surface-2 p-1.5 shadow-xl">{emojis.map((e) => <button key={e} onClick={() => react(e)} className="grid size-9 place-items-center rounded-full text-lg hover:bg-surface-3">{e}</button>)}</m.div>}</AnimatePresence>
            </div>
            <Button variant="secondary" size="sm" icon={ScreenShare} onClick={() => toast('Only hosts can share their screen')}>Share</Button>
            <Button variant="destructive" icon={PhoneOff} className="ml-auto" onClick={() => setLeave(true)}>Leave room</Button>
          </div>
        </div>
        <section className="card flex h-[640px] flex-col overflow-hidden">
          <header className="flex items-center justify-between border-b border-line px-5 py-4"><p className="font-display font-semibold">Room chat</p><span className="text-[11px] text-ink-3">members only</span></header>
          <div ref={chatRef} className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
            <AnimatePresence initial={false}>
              {msgs.map((x) => (
                <m.div key={x.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
                  <Avatar name={x.n} size={26} />
                  <div><p className={cn('flex items-center gap-1.5 text-[13px] font-semibold', x.host ? 'text-gold' : x.bs ? 'text-blue' : x.me ? 'text-green' : 'text-ink-2')}>{x.n}{x.host && <span className="rounded bg-gold-soft px-1.5 text-[9px] text-gold">HOST</span>}</p><p className="text-[13px] text-ink">{x.t}</p></div>
                </m.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="flex gap-2 border-t border-line p-3">
            <div className="flex flex-1 items-center rounded-[10px] border border-line bg-surface-2 px-3 focus-within:border-gold"><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Ask a question…" className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3" /><button onClick={() => react('🔥')} aria-label="React"><Smile className="size-4 text-ink-3 hover:text-ink" /></button></div>
            <Button size="icon" onClick={send} aria-label="Send"><SendHorizonal className="size-4" /></Button>
          </div>
        </section>
      </div>
      <Modal open={leave} onClose={() => setLeave(false)} width={420}>
        <h3 className="font-display text-xl font-bold">Leave this room?</h3>
        <p className="mt-2 text-sm text-ink-2">The room keeps going. You can rejoin from BlackStreet Live while it is still on air.</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setLeave(false)}>Stay</Button><Button variant="destructive" icon={PhoneOff} onClick={() => nav('/live')}>Leave</Button></div>
      </Modal>
    </div>
  )
}

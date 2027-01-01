import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { Check, Lock, Globe, MoreHorizontal, Bell, BellOff, Heart, MessageCircle, Share2, Pin, Image as ImageIcon, BarChart3, Send, Radio, CalendarDays, Users, LogOut, Flag, UserX, ShieldCheck, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar, Badge, Button, Empty, Modal, Panel, Tabs, Verified } from '@/components/ui'
import { LiveDot, Shine } from '@/components/fx'
import { communityById, rooms, scheduled } from '@/data/social'
import { ago, cn, copy, ngn } from '@/lib/utils'
import { usePosts, useCommunityFeed, type MyPost } from '@/store/posts'
import { LIVE } from '@/lib/env'
import { PostModeration, ReportDialog } from '@/components/live/Report'
import { JoinPaidModal } from './JoinModal'

type Post = { id: string; authorId?: string; author: string; avatar?: string; fileUrl?: string; role?: string; time: string; text: string; likes: number; comments: number; pinned?: boolean; rate?: { pair: string; buy: string; sell: string }; poll?: { q: string; opts: [string, number][] }; image?: string; file?: string; link?: string; kind?: string; mine?: boolean }
const fromMine = (p: MyPost): Post => ({ id: p.id, authorId: p.authorId, author: p.author, avatar: p.authorAvatar, fileUrl: p.fileUrl, role: p.mine === false ? undefined : 'You', time: ago(p.at), text: p.text, likes: 0, comments: 0, pinned: p.pinned, image: p.image, file: p.file, link: p.link, kind: p.kind === 'Update' || p.kind === 'Poll' ? undefined : p.kind, mine: p.mine ?? true, poll: p.poll ? { q: '', opts: p.poll.map((o) => [o, 0] as [string, number]) } : undefined })
const seedPosts = (owner: string): Post[] => [
  { id: 'p1', author: owner, role: 'Owner', time: '2h', pinned: true, text: 'Welcome to everyone who joined this week. Read the rules before posting rates — every rate needs a source and timestamp. Trades happen through P2P escrow only.', likes: 184, comments: 22 },
  { id: 'p2', author: 'Chidi Kalu', role: 'Moderator', time: '38m', text: 'Opening rates from the Lagos desk this morning. Volume is thin before 10am; expect spreads to tighten after the CBN window publishes.', likes: 96, comments: 31, rate: { pair: 'USD / NGN', buy: '₦1,608.00', sell: '₦1,614.50' } },
  { id: 'p3', author: 'Amaka Obi', time: '1h', text: 'Where do you think the parallel rate closes on Friday?', likes: 41, comments: 18, poll: { q: 'Friday close (USD/NGN)', opts: [['Below ₦1,600', 18], ['₦1,600 – ₦1,620', 54], ['Above ₦1,620', 28]] } },
  { id: 'p4', author: 'Femi Adebayo', time: '3h', text: 'Reminder: if anyone asks you to settle outside escrow "to save fees", report them. Two members lost money this month that way.', likes: 122, comments: 9 },
]
const members = ['Tunde Bakare', 'Chidi Kalu', 'Amaka Obi', 'Femi Adebayo', 'Ngozi Mbeki', 'Kwame Agyei', 'Bisi Ige', 'Yemi Adeyemi']

export default function CommunityHome() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const c = communityById(id)
  const user = useApp((s) => s.user)
  const joined = useApp((s) => s.joined.includes(id))
  const toggleJoin = useApp((s) => s.toggleJoin)
  const [tab, setTab] = useState<'feed' | 'live' | 'members' | 'about'>('feed')
  const myPosts = useCommunityFeed(id)
  const publish = usePosts((s) => s.publish)
  const hasDraft = usePosts((s) => !!s.drafts[id])
  const posts = c ? [...myPosts.map(fromMine), ...(LIVE ? [] : seedPosts(c.owner))].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned)) : []
  const [liked, setLiked] = useState<string[]>([])
  const [voted, setVoted] = useState<Record<string, number>>({})
  const [draft, setDraft] = useState('')
  const [muted, setMuted] = useState(false)
  const [menu, setMenu] = useState(false)
  const [reportC, setReportC] = useState(false)
  const [pay, setPay] = useState(false)
  const [leave, setLeave] = useState(false)
  useTitle(c?.name ?? 'Community', c ? (LIVE ? c.category : `${c.category} · ${c.members.toLocaleString()} members · ${c.online} online now`) : '')
  if (!c) return <div className="card"><Empty icon={UserX} title="Community not found" action={<Button to="/communities">Browse communities</Button>} /></div>
  const locked = !joined && c.private
  const ini = c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')

  const post = async () => {
    if (!draft.trim()) return
    const text = draft.trim()
    setDraft('')
    const ok = await publish({ community: c.id, author: user.name, kind: 'Update', text, membersOnly: c.private || c.price > 0, pinned: false, comments: true })
    if (ok) toast.success('Posted to ' + c.name); else setDraft(text)
  }
  const join = () => (c.price ? setPay(true) : (toggleJoin(c.id), toast.success(`You joined ${c.name}`)))

  return (
    <div>
      <section className="card mb-6 overflow-hidden">
        <div className="relative h-[170px] overflow-hidden">
          <m.img initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} src={c.img} alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
        </div>
        <div className="relative -mt-10 flex items-end gap-4 px-6 pb-5">
          <span className="grid size-[64px] place-items-center rounded-[14px] border border-gold/70 bg-gold-soft font-display text-2xl font-bold text-gold shadow-xl">{ini}</span>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><h1 className="font-display text-[24px] font-bold">{c.name}</h1><Verified />{c.private ? <Lock className="size-4 text-ink-3" /> : <Globe className="size-4 text-ink-3" />}</div>
            <p className="text-[13px] text-ink-3">{c.private ? 'Private' : 'Public'} · {c.category}{!LIVE && <> · {c.members.toLocaleString()} members · <span className="text-green">{c.online} online</span></>}{c.price ? ` · ${ngn(c.price, 0)} / month` : ' · Free'}</p>
          </div>
          {joined ? <Button variant="outline" icon={Check} onClick={() => setLeave(true)}>Joined</Button> : <Button icon={c.price ? Lock : undefined} className="group" onClick={join}>{c.price ? `Join · ${ngn(c.price, 0)}/mo` : 'Join community'}<Shine /></Button>}
          <Button variant="outline" size="icon" aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => { setMuted((v) => !v); toast(muted ? 'Notifications on' : 'Community muted') }}>{muted ? <BellOff className="size-4" /> : <Bell className="size-4" />}</Button>
          <div className="relative">
            <Button variant="outline" size="icon" aria-label="More" onClick={() => setMenu((v) => !v)} onBlur={() => setTimeout(() => setMenu(false), 150)}><MoreHorizontal className="size-4" /></Button>
            <AnimatePresence>{menu && (
              <m.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute top-full right-0 z-30 mt-1.5 w-48 overflow-hidden rounded-[12px] border border-line-strong bg-surface-2 py-1 shadow-2xl">
                <button onMouseDown={async () => { await copy(location.href); toast.success('Invite link copied') }} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm hover:bg-surface-3"><Link2 className="size-4" />Copy invite link</button>
                <button onMouseDown={() => (LIVE ? setReportC(true) : toast.success('Report sent to moderators'))} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm hover:bg-surface-3"><Flag className="size-4" />Report</button>
                {joined && <button onMouseDown={() => setLeave(true)} className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red hover:bg-surface-3"><LogOut className="size-4" />Leave community</button>}
              </m.div>
            )}</AnimatePresence>
          </div>
        </div>
        <div className="px-6"><Tabs id="commtabs" className="border-0" value={tab} onChange={setTab} tabs={LIVE ? [{ value: 'feed', label: 'Feed' }, { value: 'about', label: 'About' }] : [{ value: 'feed', label: 'Feed' }, { value: 'live', label: 'Live & events' }, { value: 'members', label: 'Members' }, { value: 'about', label: 'About' }]} /></div>
      </section>

      <div className="split grid grid-cols-[minmax(0,1fr)_340px] gap-6">
        <div className="relative">
          {locked && (
            <div className="absolute inset-0 z-10 flex items-start justify-center bg-gradient-to-b from-bg/30 via-bg/85 to-bg pt-40">
              <div className="card w-[420px] p-6 text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-gold-soft text-gold"><Lock className="size-5" /></span>
                <p className="mt-4 font-display text-lg font-semibold">This is a private community</p>
                <p className="mt-1 text-sm text-ink-2">Join to read the feed, post rates and enter live rooms.</p>
                <Button className="group mt-5" onClick={join}>{c.price ? `Join for ${ngn(c.price, 0)}/month` : 'Join'}<Shine /></Button>
              </div>
            </div>
          )}
          <AnimatePresence mode="wait">
            <m.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('space-y-4', locked && 'pointer-events-none max-h-[700px] overflow-hidden blur-[3px] select-none')}>
              {tab === 'feed' && (
                <>
                  <div className="card p-4">
                    <div className="flex gap-3"><Avatar name={user.name} src={user.avatar} size={38} /><textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} placeholder={`Share a rate, question or update with ${c.name}…`} className="flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-ink-3" /></div>
                    <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
                      <div className="flex items-center gap-1 text-ink-3">{([[ImageIcon, 'Photo'], [BarChart3, 'Poll']] as const).map(([I, l]) => <button key={l} title={`Add ${l.toLowerCase()} in the editor`} aria-label={l} onClick={() => nav(`/communities/${c.id}/post`)} className="rounded-md p-2 hover:bg-surface-3 hover:text-ink"><I className="size-4" /></button>)}<button onClick={() => nav(`/communities/${c.id}/post`)} className="ml-1 rounded-md px-2 py-1 text-xs font-semibold text-gold hover:bg-gold/10">{hasDraft ? 'Continue draft' : 'Open editor'}</button></div>
                      <Button size="sm" icon={Send} disabled={!draft.trim()} onClick={post}>Post</Button>
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {posts.map((p) => {
                      const isLiked = liked.includes(p.id)
                      const total = p.poll ? p.poll.opts.reduce((a, [, n]) => a + n, 0) + (voted[p.id] !== undefined ? 1 : 0) : 0
                      return (
                        <m.article layout key={p.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className={cn('card p-5', p.pinned && 'border-gold/40')}>
                          {p.pinned && <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold text-gold"><Pin className="size-3" />PINNED</p>}
                          <div className="flex items-center gap-3"><Avatar name={p.author} src={p.avatar ?? (p.mine ? user.avatar : undefined)} size={38} /><div><p className="flex items-center gap-2 text-sm font-semibold">{p.author}{p.role && <Badge tone={p.role === 'Owner' || p.role === 'You' ? 'gold' : 'blue'} className="py-0 text-[10px]">{p.role}</Badge>}</p><p className="text-[11px] text-ink-3">{p.time === 'just now' ? p.time : `${p.time} ago`}{p.kind && <span className="ml-1.5 font-semibold text-gold">· {p.kind}</span>}</p></div></div>
                          <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{p.text}</p>
                          {p.image && <img src={p.image} alt="" className="mt-3 max-h-80 w-full rounded-[12px] border border-line object-cover" />}
                          {(p.file || p.link) && <div className="mt-3 flex flex-wrap gap-2 text-xs">{p.file && <a href={p.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5"><ImageIcon className="size-3.5 text-gold" />{p.file}</a>}{p.link && <a href={p.link} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5 text-gold hover:underline"><Link2 className="size-3.5" />{p.link.replace(/^https?:\/\//, '')}</a>}</div>}
                          {p.rate && <div className="mt-3 grid grid-cols-3 rounded-[12px] border border-line bg-surface-2 p-4 text-center"><div><p className="text-[11px] text-ink-3">Pair</p><p className="font-display font-semibold">{p.rate.pair}</p></div><div><p className="text-[11px] text-ink-3">Buy</p><p className="font-display font-semibold text-green">{p.rate.buy}</p></div><div><p className="text-[11px] text-ink-3">Sell</p><p className="font-display font-semibold text-red">{p.rate.sell}</p></div></div>}
                          {p.poll && (
                            <div className="mt-3 space-y-2">
                              {p.poll.opts.map(([o, n], i) => {
                                const v = voted[p.id]; const cnt = n + (v === i ? 1 : 0); const pct = Math.round((cnt / total) * 100)
                                return (
                                  <button key={o} disabled={v !== undefined} onClick={() => setVoted((x) => ({ ...x, [p.id]: i }))} className={cn('relative w-full overflow-hidden rounded-[10px] border px-4 py-2.5 text-left text-sm', v === i ? 'border-gold' : 'border-line hover:border-line-strong')}>
                                    {v !== undefined && <m.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7 }} className="absolute inset-y-0 left-0 bg-gold/15" />}
                                    <span className="relative flex justify-between"><span>{o}</span>{v !== undefined && <span className="font-semibold">{pct}%</span>}</span>
                                  </button>
                                )
                              })}
                              <p className="text-[11px] text-ink-3">{total} votes</p>
                            </div>
                          )}
                          <div className="mt-4 flex gap-5 border-t border-line pt-3 text-[13px] text-ink-3">
                            <button onClick={() => setLiked((l) => (isLiked ? l.filter((x) => x !== p.id) : [...l, p.id]))} className={cn('flex items-center gap-1.5 hover:text-ink', isLiked && 'text-red')}><m.span animate={isLiked ? { scale: [1, 1.4, 1] } : {}}><Heart className={cn('size-4', isLiked && 'fill-red')} /></m.span>{p.likes + (isLiked ? 1 : 0)}</button>
                            <button className="flex items-center gap-1.5 hover:text-ink"><MessageCircle className="size-4" />{p.comments}</button>
                            <button onClick={async () => { await copy(`${location.href}#${p.id}`); toast('Link copied') }} className="flex items-center gap-1.5 hover:text-ink"><Share2 className="size-4" />Share</button>
                            <PostModeration cid={c.id} post={p} />
                          </div>
                        </m.article>
                      )
                    })}
                  </AnimatePresence>
                </>
              )}
              {tab === 'live' && (
                <>
                  {rooms.slice(0, 3).map((r) => (
                    <div key={r.id} className="card flex items-center gap-4 p-5"><span className="grid size-11 place-items-center rounded-[10px] bg-red-soft text-red"><Radio className="size-5" /></span><div className="flex-1"><p className="flex items-center gap-2 text-[11px] font-semibold text-red"><LiveDot />LIVE · {r.listeners} listening</p><p className="font-display font-semibold">{r.title}</p></div><Button onClick={() => nav(`/live/${r.id}`)}>Join room</Button></div>
                  ))}
                  {scheduled.map((s) => (
                    <div key={s.id} className="card flex items-center gap-4 p-5"><span className="grid size-11 place-items-center rounded-[10px] bg-gold-soft text-gold"><CalendarDays className="size-5" /></span><div className="flex-1"><p className="text-[11px] text-ink-3">{s.when}</p><p className="font-display font-semibold">{s.title}</p></div><Button variant="outline" onClick={() => toast.success('Reminder set', { description: s.when })}>Remind me</Button></div>
                  ))}
                </>
              )}
              {tab === 'members' && (
                <div className="card divide-y divide-line">
                  {members.map((n, i) => (
                    <div key={n} className="flex items-center gap-3 px-5 py-3.5"><Avatar name={n} size={38} online={i % 3 !== 2} /><div className="flex-1"><p className="text-sm font-semibold">{n}</p><p className="text-[11px] text-ink-3">{i === 0 ? 'Owner' : i === 1 ? 'Moderator' : `Member since ${2022 + (i % 4)}`}</p></div><Button size="sm" variant="outline" to={`/messages`}>Message</Button></div>
                  ))}
                </div>
              )}
              {tab === 'about' && (
                <Panel title="About">
                  <p className="text-sm leading-relaxed text-ink-2">{c.desc}</p>
                  <p className="mt-5 mb-3 text-[11px] font-semibold tracking-[0.14em] text-ink-3 uppercase">Rules</p>
                  <ol className="space-y-2.5">{c.rules.map((r, i) => <li key={r} className="flex gap-3 text-sm text-ink-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-gold-soft text-[10px] font-bold text-gold">{i + 1}</span>{r}</li>)}</ol>
                </Panel>
              )}
            </m.div>
          </AnimatePresence>
        </div>
        <div className="space-y-5">
          {!LIVE && <><Panel title="Live now">
            <button onClick={() => nav('/live/lagos-hub')} className="w-full rounded-[12px] border border-red/40 bg-red/[0.05] p-4 text-left hover:border-red/70">
              <p className="flex items-center gap-2 text-[11px] font-semibold text-red"><LiveDot />LIVE · 42 listening</p>
              <p className="mt-1.5 font-display font-semibold">Morning rate call — where the parallel market opens</p>
              <div className="mt-3 flex -space-x-2">{members.slice(0, 5).map((n) => <Avatar key={n} name={n} size={26} className="ring-2 ring-surface" />)}</div>
            </button>
          </Panel>
          <Panel title="Community stats">
            {[['Members', c.members.toLocaleString(), Users], ['Online now', String(c.online), Radio], ['Verified traders', `${Math.round(c.members * 0.38).toLocaleString()}`, ShieldCheck]].map(([l, v, I]) => {
              const Ic = I as typeof Users
              return <div key={l as string} className="flex items-center gap-3 py-2 text-sm"><Ic className="size-4 text-ink-3" /><span className="flex-1 text-ink-2">{l as string}</span><span className="font-semibold">{v as string}</span></div>
            })}
          </Panel></>}
          <Panel title="Owner">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><Avatar name={c.owner} size={40} /><div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">{c.owner}<Verified /></p><p className="text-[11px] text-ink-3">Created {c.name}</p></div></div>
          </Panel>
        </div>
      </div>
      {LIVE && <ReportDialog open={reportC} onClose={() => setReportC(false)} target={{ kind: 'community', cid: c.id, excerpt: c.name }} />}
      <JoinPaidModal open={pay} onClose={() => setPay(false)} name={c.name} price={c.price} members={c.members} onJoined={() => toggleJoin(c.id)} />
      <Modal open={leave} onClose={() => setLeave(false)}>
        <h3 className="font-display text-[22px] font-bold">Leave {c.name}?</h3>
        <p className="mt-2 text-sm text-ink-2">{c.price ? 'Your subscription will not renew. You keep access until the end of the current billing month.' : 'You can rejoin at any time.'}</p>
        <div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setLeave(false)}>Stay</Button><Button variant="destructive" icon={LogOut} onClick={() => { toggleJoin(c.id); setLeave(false); toast('You left ' + c.name) }}>Leave</Button></div>
      </Modal>
    </div>
  )
}

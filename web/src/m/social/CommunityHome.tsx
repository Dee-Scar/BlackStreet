import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { BellOff, Bell, FileText, Heart, Link2, Lock, LogOut, MessageCircle, MoreHorizontal, Paperclip, Pencil, Radio, SearchX, Share2, Star, TrendingUp, TriangleAlert, Award, Pin, ChevronRight, Flag } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MHeader, MIconBtn, MSheet, useHasTabBar } from '@/components/mobile'
import { communityById, rooms } from '@/data/social'
import { ago, cn, ngn } from '@/lib/utils'
import { usePosts, useCommunityFeed, type MyPost } from '@/store/posts'
import { LIVE } from '@/lib/env'
import { PostModeration, ReportDialog } from '@/components/live/Report'
import { mBtn } from '@/m/p2p/shared'
import { GroupTile, MJoinSheet } from './shared'

type Tag = 'Signal' | 'Alert' | 'Recap' | 'Pinned'
type Post = { id: string; author: string; avatar?: string; time: string; text: string; likes: number; comments: number; tag?: Tag; image?: string; poll?: string[]; file?: string; fileUrl?: string; link?: string; mine?: boolean; authorId?: string }
const fromMine = (p: MyPost): Post => ({ id: p.id, author: p.author, avatar: p.authorAvatar, time: ago(p.at) === 'just now' ? 'just now' : `${ago(p.at)} ago`, text: p.text, likes: 0, comments: 0, tag: p.pinned ? 'Pinned' : p.kind === 'Signal' || p.kind === 'Alert' || p.kind === 'Recap' ? p.kind : undefined, image: p.image, poll: p.poll, file: p.file, fileUrl: p.fileUrl, link: p.link, mine: p.mine ?? true, authorId: p.authorId })
const TAG: Record<Tag, { c: string; I: typeof TrendingUp }> = {
  Signal: { c: 'border-gold/40 bg-gold/10 text-gold', I: TrendingUp },
  Alert: { c: 'border-amber/40 bg-amber/10 text-amber', I: TriangleAlert },
  Recap: { c: 'border-green/40 bg-green/10 text-green', I: Award },
  Pinned: { c: 'border-line-strong bg-surface-3 text-ink-2', I: Pin },
}
const seed = (owner: string): Post[] => [
  { id: 'p0', author: owner, time: '2 h ago', text: 'Welcome to everyone who joined this week. Every rate needs a source and timestamp. Trades happen through P2P escrow only.', likes: 184, comments: 22, tag: 'Pinned' },
  { id: 'p1', author: 'Kola_Assets', time: '12 min ago', text: 'GTB corridor is paying ₦1,614 right now, up 0.4% since the open. Bank rails are clean this morning.', likes: 42, comments: 8, tag: 'Signal' },
  { id: 'p2', author: 'MoniVault', time: '1 h ago', text: 'Heads up: PalmPay settlements are delayed ~20 min. Don’t panic if escrow looks slow.', likes: 118, comments: 26, tag: 'Alert' },
  { id: 'p3', author: 'Zainab_T', time: '3 h ago', text: 'Settled ₦42m across 18 escrow orders this week with zero disputes. Weekly recap in Files.', likes: 204, comments: 51, tag: 'Recap' },
]
const FILES = [['Weekly recap · wk 50.pdf', '1.2 MB'], ['Corridor rate sheet.xlsx', '84 KB'], ['Escrow checklist.pdf', '310 KB']]

export default function MCommunityHome() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const c = communityById(id)
  const joined = useApp((s) => s.joined.includes(id))
  const toggleJoin = useApp((s) => s.toggleJoin)
  const tabs = useHasTabBar()
  const [tab, setTab] = useState<'feed' | 'signals' | 'rooms' | 'files'>('feed')
  const myPosts = useCommunityFeed(id)
  const hasDraft = usePosts((s) => !!s.drafts[id])
  const posts = c ? [...myPosts.filter((p) => p.pinned).map(fromMine), ...myPosts.filter((p) => !p.pinned).map(fromMine), ...(LIVE ? [] : seed(c.owner))] : []
  const [liked, setLiked] = useState<string[]>([])
  const [menu, setMenu] = useState(false)
  const [reportC, setReportC] = useState(false)
  const [muted, setMuted] = useState(false)
  const [pay, setPay] = useState(false)
  useTitle(c?.name ?? 'Community')
  if (!c) return (
    <div>
      <MHeader back="/communities" title="Community" />
      <div className="mt-16 flex flex-col items-center text-center"><SearchX className="size-10 text-ink-3" /><p className="mt-3 font-display text-lg font-semibold">Community not found</p></div>
    </div>
  )
  const locked = !joined && (c.private || c.price > 0)
  const join = () => (c.price ? setPay(true) : (toggleJoin(c.id), toast.success(`You joined ${c.name}`)))
  const shown = tab === 'signals' ? posts.filter((p) => p.tag === 'Signal' || p.tag === 'Alert') : posts
  const share = async () => { try { await navigator.share?.({ title: c.name, url: location.href }) } catch { /* dismissed */ } }

  return (
    <div>
      <MHeader back="/communities" title={c.name} right={<MIconBtn icon={MoreHorizontal} label="More" className="border-0 bg-transparent" onClick={() => setMenu(true)} />} />
      <div className="flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
        <GroupTile name={c.name} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-3">{LIVE ? c.category : `${c.members.toLocaleString()} members · ${c.online} online`}</p>
          <p className={cn('truncate text-xs font-semibold', joined ? 'text-green' : 'text-ink-2')}>{joined ? (c.price && !LIVE ? 'Your subscription renews 4 Jan' : 'You’re a member') : c.price ? `${ngn(c.price, 0)} / month` : 'Free to join'}</p>
        </div>
        {joined
          ? <span className="flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold"><Star className="size-3.5" />{c.price ? 'Gold' : 'Member'}</span>
          : <button type="button" onClick={join} className="h-9 rounded-[10px] bg-gold px-3.5 text-[13px] font-semibold text-on-gold">{c.price ? 'Subscribe' : 'Join'}</button>}
      </div>

      <div className="mt-3 flex gap-2">
        {(LIVE ? [['feed', 'Feed'], ['signals', 'Signals']] as const : [['feed', 'Feed'], ['signals', 'Signals'], ['rooms', 'Rooms'], ['files', 'Files']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn('h-8 rounded-full border px-3.5 text-[13px] font-medium', tab === k ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}>{l}</button>
        ))}
      </div>

      <div className={cn('relative mt-3', locked && 'max-h-[420px] overflow-hidden')}>
        <AnimatePresence mode="wait">
          <m.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn('space-y-2.5', locked && 'pointer-events-none blur-[3px] select-none')}>
            {(tab === 'feed' || tab === 'signals') && shown.map((p) => {
              const tg = p.tag ? TAG[p.tag] : null
              const on = liked.includes(p.id)
              return (
                <div key={p.id} className="rounded-[16px] border border-line bg-surface p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.author} src={p.avatar} size={36} />
                    <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-semibold">{p.author}{p.mine && <span className="ml-1.5 text-xs font-medium text-gold">You</span>}</p><p className="text-xs text-ink-3">{p.time}</p></div>
                    {tg && <span className={cn('flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold', tg.c)}><tg.I className="size-3" />{p.tag}</span>}
                  </div>
                  <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-2">{p.text}</p>
                  {p.image && <img src={p.image} alt="" className="mt-3 max-h-64 w-full rounded-[12px] border border-line object-cover" />}
                  {p.poll && <div className="mt-3 space-y-1.5">{p.poll.map((o) => <button key={o} type="button" onClick={() => toast.success('Vote recorded', { description: o })} className="flex h-10 w-full items-center rounded-[10px] border border-line-strong bg-surface-2 px-3.5 text-left text-sm font-medium active:border-gold/60">{o}</button>)}</div>}
                  {(p.file || p.link) && <div className="mt-3 flex flex-wrap gap-2 text-xs">{p.file && (p.fileUrl ? <a href={p.fileUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5"><Paperclip className="size-3.5 text-gold" />{p.file}</a> : <span className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5"><Paperclip className="size-3.5 text-gold" />{p.file}</span>)}{p.link && <a href={p.link} target="_blank" rel="noreferrer" className="flex max-w-full items-center gap-1.5 truncate rounded-full bg-surface-3 px-3 py-1.5 text-gold"><Link2 className="size-3.5" />{p.link.replace(/^https?:\/\//, '')}</a>}</div>}
                  <div className="mt-3 flex items-center gap-5 text-xs text-ink-3">
                    <button type="button" onClick={() => setLiked((l) => (on ? l.filter((x) => x !== p.id) : [...l, p.id]))} className={cn('flex items-center gap-1.5', on && 'text-red')}><m.span key={String(on)} initial={{ scale: 0.6 }} animate={{ scale: 1 }}><Heart className="size-4" fill={on ? 'currentColor' : 'none'} /></m.span>{p.likes + (on ? 1 : 0)}</button>
                    <span className="flex items-center gap-1.5"><MessageCircle className="size-4" />{p.comments}</span>
                    <button type="button" onClick={share} aria-label="Share"><Share2 className="size-4" /></button>
                    <PostModeration cid={c.id} post={p} />
                  </div>
                </div>
              )
            })}
            {tab === 'rooms' && rooms.slice(0, 3).map((r) => (
              <button key={r.id} type="button" onClick={() => nav(`/live/${r.id}`)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left">
                <span className="grid size-10 place-items-center rounded-[10px] bg-red/15 text-red"><Radio className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{r.title}</span><span className="block text-xs text-ink-3">{r.speakers} speakers · {r.listeners} listening</span></span>
                <span className="text-xs font-semibold text-red">Live</span>
              </button>
            ))}
            {tab === 'files' && FILES.map(([n, s]) => (
              <button key={n} type="button" onClick={() => toast('Download started', { description: n })} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface p-3.5 text-left">
                <span className="grid size-10 place-items-center rounded-[10px] bg-surface-3 text-gold"><FileText className="size-[18px]" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{n}</span><span className="block text-xs text-ink-3">{s}</span></span>
              </button>
            ))}
          </m.div>
        </AnimatePresence>
        {locked && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-transparent via-bg/80 to-bg px-6 text-center">
            <span className="grid size-14 place-items-center rounded-full border border-gold/50 bg-gold/10 text-gold"><Lock className="size-6" /></span>
            <p className="mt-3 font-display text-lg font-bold">Members only</p>
            <p className="mt-1 text-sm text-ink-2">{c.desc}</p>
            <button type="button" onClick={join} className={cn(mBtn.gold, 'mt-4 w-full flex-none')}>{c.price ? `Subscribe for ${ngn(c.price, 0)}` : 'Join community'}</button>
          </div>
        )}
      </div>

      {!locked && (
        <>
          <div aria-hidden className="h-20" />
          <div className="fixed inset-x-0 z-30 bg-gradient-to-t from-bg via-bg/95 to-transparent px-5 pt-5 pb-3" style={{ bottom: tabs ? 'calc(82px + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)' }}>
            <button type="button" onClick={() => nav(`/communities/${c.id}/post`)} className="mx-auto flex h-12 w-full max-w-[440px] items-center gap-3 rounded-full border border-line-strong bg-surface px-4 text-left active:border-gold/60">
              <Pencil className="size-4 text-gold" />
              <span className="min-w-0 flex-1 truncate text-sm text-ink-3">{hasDraft ? 'Continue your draft…' : 'Share an update with the desk…'}</span>
              <ChevronRight className="size-[18px] text-ink-3" />
            </button>
          </div>
        </>
      )}

      <MSheet open={menu} onClose={() => setMenu(false)}>
        {[[muted ? Bell : BellOff, muted ? 'Unmute notifications' : 'Mute notifications', () => { setMuted(!muted); toast(muted ? 'Notifications on' : 'Muted for 8 hours') }], [Share2, 'Share community', share], ...(LIVE ? [[Flag, 'Report community', () => setReportC(true)]] : []), ...(joined ? [[LogOut, 'Leave community', () => { toggleJoin(c.id); toast(`You left ${c.name}`) }]] : [])].map(([I, l, f]) => {
          const Icon = I as typeof Bell
          return <button key={l as string} type="button" onClick={() => { setMenu(false); (f as () => void)() }} className={cn('flex w-full items-center gap-3 rounded-[12px] px-2 py-3.5 text-[15px] font-medium active:bg-surface-2', l === 'Leave community' && 'text-red')}><Icon className="size-5" />{l as string}</button>
        })}
      </MSheet>
      {LIVE && <ReportDialog open={reportC} onClose={() => setReportC(false)} target={{ kind: 'community', cid: c.id, excerpt: c.name }} />}
      <MJoinSheet open={pay} onClose={() => setPay(false)} name={c.name} price={c.price} onJoined={() => toggleJoin(c.id)} />
    </div>
  )
}

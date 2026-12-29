import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { m } from 'motion/react'
import { Award, BarChart3, Check, ChevronDown, Image as ImageIcon, Link2, Lock, MessageSquare, Paperclip, Plus, TrendingUp, TriangleAlert, X } from 'lucide-react'
import { toast } from 'sonner'
import { SPARK } from '@/lib/env'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { usePosts, pendingFiles, POST_MAX, type Draft, type PostKind } from '@/store/posts'
import { Avatar, Toggle } from '@/components/ui'
import { MIconBtn, MSheet } from '@/components/mobile'
import { communities, communityById } from '@/data/social'
import { cn } from '@/lib/utils'
import { mBtn } from '@/m/p2p/shared'
import { GroupTile } from './shared'

export const KINDS: { k: PostKind; I: typeof TrendingUp }[] = [
  { k: 'Update', I: MessageSquare }, { k: 'Signal', I: TrendingUp }, { k: 'Alert', I: TriangleAlert }, { k: 'Recap', I: Award }, { k: 'Poll', I: BarChart3 },
]
const blank = (gated: boolean): Draft => ({ kind: 'Update', text: '', membersOnly: gated, pinned: false, comments: true })

/** Shared composer state for M44.1 / 16.3: loads the saved draft and publishes to the feed. */
export function useComposer() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const user = useApp((s) => s.user)
  const joined = useApp((s) => s.joined)
  const publish = usePosts((s) => s.publish)
  const saveDraft = usePosts((s) => s.saveDraft)
  const c = communityById(id)
  const gated = !!c && (c.private || c.price > 0)
  const [d, setD] = useState<Draft>(() => usePosts.getState().drafts[id] ?? blank(gated))
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  const mine = communities.filter((x) => x.id === id || joined.includes(x.id) || (!x.private && !x.price))
  const pollOk = d.kind !== 'Poll' || (d.poll ?? []).filter((o) => o.trim()).length >= 2
  const ready = !!d.text.trim() && d.text.length <= POST_MAX && pollOk
  const [busy, setBusy] = useState(false)
  const post = async () => {
    if (!c || busy) return
    if (!d.text.trim()) return toast.error('Write something first')
    if (!pollOk) return toast.error('Add at least two poll options')
    setBusy(true)
    const ok = await publish({ ...d, text: d.text.trim(), poll: d.kind === 'Poll' ? d.poll?.filter((o) => o.trim()) : undefined, community: c.id, author: user.name })
    setBusy(false)
    if (!ok) return
    toast.success(`Posted to ${c.name}`, { description: d.membersOnly ? 'Visible to members only.' : 'Members see it in full; others see a preview.' })
    nav(`/communities/${c.id}`, { replace: true })
  }
  const keepDraft = () => { if (c && d.text.trim()) { saveDraft(c.id, d); toast('Draft saved', { description: 'It will be here when you come back.' }) } }
  const switchTo = (cid: string) => { if (c && d.text.trim()) saveDraft(c.id, d); nav(`/communities/${cid}/post`, { replace: true }) }
  useEffect(() => { setD(usePosts.getState().drafts[id] ?? blank(gated)) }, [id, gated])
  return { c, d, set, user, mine, ready: ready && !busy, busy, post, keepDraft, switchTo, gated, nav }
}

/** Attachment pickers shared by both layouts. */
export function useAttach(set: (p: Partial<Draft>) => void) {
  const img = useRef<HTMLInputElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const inputs = (
    <>
      <input ref={img} type="file" accept="image/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0]; if (!f) return
        if (f.size > 4 * 1024 * 1024) return toast.error('Image is over 4 MB')
        const r = new FileReader(); r.onload = () => set({ image: String(r.result) }); r.readAsDataURL(f)
      }} />
      <input ref={file} type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { pendingFiles.set(f.name, f); set({ file: f.name }) } }} />
    </>
  )
  const soon = () => void toast('Photo and file uploads are coming soon', { description: 'Text, links and polls post now.' })
  return { inputs, pickImage: () => (SPARK ? soon() : img.current?.click()), pickFile: () => (SPARK ? soon() : file.current?.click()) }
}

export function Attachments({ d, set, className }: { d: Draft; set: (p: Partial<Draft>) => void; className?: string }) {
  if (!d.image && !d.file && !d.link && d.kind !== 'Poll') return null
  const poll = d.poll ?? ['', '']
  return (
    <div className={cn('space-y-2', className)}>
      {d.image && (
        <div className="relative overflow-hidden rounded-[14px] border border-line">
          <img src={d.image} alt="Attached" className="max-h-56 w-full object-cover" />
          <button type="button" aria-label="Remove photo" onClick={() => set({ image: undefined })} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-bg/80 text-ink"><X className="size-4" /></button>
        </div>
      )}
      {[[d.file, Paperclip, 'file'], [d.link, Link2, 'link']].map(([v, I, k]) => v && (
        <div key={k as string} className="flex items-center gap-3 rounded-[12px] border border-line bg-surface-2 px-3.5 py-2.5 text-sm">
          {(() => { const Icon = I as typeof Link2; return <Icon className="size-4 shrink-0 text-gold" /> })()}
          <span className="min-w-0 flex-1 truncate">{v as string}</span>
          <button type="button" aria-label={`Remove ${k}`} onClick={() => set({ [k as string]: undefined })} className="text-ink-3"><X className="size-4" /></button>
        </div>
      ))}
      {d.kind === 'Poll' && (
        <div className="rounded-[14px] border border-line bg-surface-2 p-3">
          <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-ink-3">POLL OPTIONS</p>
          {poll.map((o, i) => (
            <div key={i} className="mb-2 flex items-center gap-2">
              <input value={o} maxLength={60} onChange={(e) => set({ poll: poll.map((x, j) => (j === i ? e.target.value : x)) })} placeholder={`Option ${i + 1}`} className="h-10 min-w-0 flex-1 rounded-[10px] border border-line bg-surface px-3 text-sm outline-none focus:border-gold/60" />
              {poll.length > 2 && <button type="button" aria-label={`Remove option ${i + 1}`} onClick={() => set({ poll: poll.filter((_, j) => j !== i) })} className="text-ink-3"><X className="size-4" /></button>}
            </div>
          ))}
          {poll.length < 4 && <button type="button" onClick={() => set({ poll: [...poll, ''] })} className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><Plus className="size-4" />Add option</button>}
        </div>
      )}
    </div>
  )
}

/** M44.1 — Communities · New post */
export default function MNewPost() {
  const { c, d, set, user, mine, ready, post, keepDraft, switchTo, gated, nav } = useComposer()
  const { inputs, pickImage, pickFile } = useAttach(set)
  const [picker, setPicker] = useState(false)
  const [linkSheet, setLinkSheet] = useState(false)
  const [link, setLink] = useState('')
  useTitle('New post')
  if (!c) return <Navigate to="/communities" replace />
  const close = () => { keepDraft(); nav(`/communities/${c.id}`) }
  const addLink = () => {
    const v = link.trim(); if (!v) return
    try { new URL(v.startsWith('http') ? v : `https://${v}`) } catch { return toast.error('That doesn’t look like a link') }
    set({ link: v.startsWith('http') ? v : `https://${v}` }); setLink(''); setLinkSheet(false)
  }

  return (
    <div>
      {inputs}
      <div className="flex items-center gap-3 pt-[max(14px,env(safe-area-inset-top))] pb-4">
        <MIconBtn icon={X} label="Close" className="border-0 bg-transparent" onClick={close} />
        <h1 className="flex-1 font-display text-[20px] font-bold">New post</h1>
        <button type="button" onClick={post} disabled={!ready} className="h-10 rounded-[12px] bg-gold px-5 font-display text-[15px] font-semibold text-on-gold transition-opacity disabled:opacity-40">Post</button>
      </div>

      <button type="button" onClick={() => setPicker(true)} className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-left">
        <GroupTile name={c.name} size={36} />
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{c.name}</span><span className="block truncate text-xs text-ink-3">{c.members.toLocaleString()} members · posting as {user.first}</span></span>
        <ChevronDown className="size-4 text-ink-3" />
      </button>

      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
        {KINDS.filter((x) => x.k !== 'Poll').map(({ k, I }) => (
          <button key={k} type="button" onClick={() => set({ kind: k })} className={cn('flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium', d.kind === k ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2')}><I className="size-3.5" />{k}</button>
        ))}
      </div>

      <div className={cn('mt-3 rounded-[16px] border bg-surface p-3.5 transition-colors', d.text.length > POST_MAX ? 'border-red/60' : 'border-gold/50')}>
        <div className="flex gap-3">
          <Avatar name={user.name} src={user.avatar} size={34} />
          <textarea autoFocus value={d.text} onChange={(e) => set({ text: e.target.value })} rows={6} aria-label="Post text"
            placeholder={d.kind === 'Signal' ? 'Share a rate with its source and time…' : d.kind === 'Alert' ? 'What should the desk watch out for?' : d.kind === 'Poll' ? 'Ask the desk a question…' : `Share an update with ${c.name}…`}
            className="min-h-[132px] flex-1 resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-ink-3" />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-ink-3"><span>Markdown supported</span><span className={cn('font-mono', d.text.length > POST_MAX && 'text-red')}>{d.text.length} / {POST_MAX.toLocaleString()}</span></div>
      </div>

      <Attachments d={d} set={set} className="mt-3" />

      <div className="mt-3 grid grid-cols-4 gap-2">
        {([[ImageIcon, 'Photo', pickImage, !!d.image], [BarChart3, 'Poll', () => set(d.kind === 'Poll' ? { kind: 'Update' } : { kind: 'Poll', poll: d.poll ?? ['', ''] }), d.kind === 'Poll'], [Paperclip, 'File', pickFile, !!d.file], [Link2, 'Link', () => setLinkSheet(true), !!d.link]] as const).map(([I, l, f, on]) => (
          <m.button key={l} type="button" whileTap={{ scale: 0.95 }} onClick={f} className={cn('flex h-[60px] flex-col items-center justify-center gap-1.5 rounded-[14px] border bg-surface text-[12px] font-medium', on ? 'border-gold/60 text-gold' : 'border-line text-ink-2')}>
            <I className="size-[18px] text-gold" />{l}
          </m.button>
        ))}
      </div>

      {gated && (
        <div className="mt-3 flex items-center gap-3 rounded-[14px] border border-line bg-surface px-3.5 py-3">
          <Lock className="size-[18px] text-ink-3" />
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">Members only</span><span className="block text-xs text-ink-3">{d.membersOnly ? 'Only paid desk members can see this' : 'Non-members see a short preview'}</span></span>
          <Toggle on={d.membersOnly} label="Members only" onChange={(v) => set({ membersOnly: v })} />
        </div>
      )}

      <MSheet open={picker} onClose={() => setPicker(false)} title="Post to">
        <div className="space-y-2">
          {mine.map((x) => (
            <button key={x.id} type="button" onClick={() => { setPicker(false); if (x.id !== c.id) switchTo(x.id) }} className={cn('flex w-full items-center gap-3 rounded-[14px] border px-3.5 py-3 text-left', x.id === c.id ? 'border-gold/60 bg-gold/[0.06]' : 'border-line bg-surface-2')}>
              <GroupTile name={x.name} size={34} />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{x.name}</span><span className="block text-xs text-ink-3">{x.members.toLocaleString()} members</span></span>
              {x.id === c.id && <Check className="size-4 text-gold" />}
            </button>
          ))}
        </div>
      </MSheet>
      <MSheet open={linkSheet} onClose={() => setLinkSheet(false)} title="Add a link">
        <form onSubmit={(e) => { e.preventDefault(); addLink() }}>
          <input autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" inputMode="url" className="h-12 w-full rounded-[12px] border border-line-strong bg-surface-2 px-4 text-[15px] outline-none focus:border-gold/60" />
          <button type="submit" className={cn(mBtn.gold, 'mt-4 w-full flex-none')}><Link2 className="size-[18px]" />Attach link</button>
        </form>
      </MSheet>
    </div>
  )
}

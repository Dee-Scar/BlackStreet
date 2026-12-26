import { useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Bold, Check, ChevronDown, Globe, Image as ImageIcon, Italic, Link2, List, Lock, Paperclip, Save, Send, Smile } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { POST_MAX } from '@/store/posts'
import { Avatar, BackLink, Button, Modal, Radio, Toggle } from '@/components/ui'
import { cn } from '@/lib/utils'
import { GroupTile } from '@/m/social/shared'
import { Attachments, KINDS, useAttach, useComposer } from '@/m/social/NewPost'

const EMOJI = ['📈', '📉', '⚠️', '✅', '🔥', '💵', '🇳🇬', '🕐']

/** 16.3 — Communities · New post */
export default function NewPost() {
  const { c, d, set, user, mine, ready, post, keepDraft, switchTo, gated, nav } = useComposer()
  const { inputs, pickImage, pickFile } = useAttach(set)
  const ta = useRef<HTMLTextAreaElement>(null)
  const [pick, setPick] = useState(false)
  const [emoji, setEmoji] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [link, setLink] = useState('')
  const [notify, setNotify] = useState(true)
  useTitle('New post', c ? `Posting to ${c.name}` : undefined)
  if (!c) return <Navigate to="/communities" replace />

  /** Wrap the selection (or insert at the caret) with markdown. */
  const wrap = (before: string, after = before, line = false) => {
    const el = ta.current; if (!el) return
    const { selectionStart: a, selectionEnd: b, value } = el
    const sel = value.slice(a, b) || (line ? '' : 'text')
    const ins = line ? sel.split('\n').map((l) => before + l).join('\n') : before + sel + after
    set({ text: value.slice(0, a) + ins + value.slice(b) })
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + ins.length - (line ? 0 : after.length)) })
  }
  const insert = (s: string) => { const el = ta.current; const a = el?.selectionStart ?? d.text.length; set({ text: d.text.slice(0, a) + s + d.text.slice(a) }); setEmoji(false); requestAnimationFrame(() => el?.focus()) }
  const addLink = () => {
    const v = link.trim(); if (!v) return
    const url = v.startsWith('http') ? v : `https://${v}`
    try { new URL(url) } catch { return toast.error('That doesn’t look like a link') }
    set({ link: url }); setLink(''); setLinkOpen(false)
  }
  const tools: [typeof Bold, string, () => void][] = [
    [Bold, 'Bold', () => wrap('**')], [Italic, 'Italic', () => wrap('_')], [List, 'Bulleted list', () => wrap('- ', '', true)],
    [Link2, 'Add link', () => setLinkOpen(true)], [ImageIcon, 'Add photo', pickImage], [Paperclip, 'Attach file', pickFile], [Smile, 'Emoji', () => setEmoji((v) => !v)],
  ]

  return (
    <div>
      {inputs}
      <BackLink to={`/communities/${c.id}`}>Back to community</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <section className="card self-start p-6">
          <div className="relative">
            <button type="button" onClick={() => setPick((v) => !v)} className="flex w-full items-center gap-3 rounded-[14px] bg-surface-2 px-4 py-3 text-left hover:bg-surface-3">
              <GroupTile name={c.name} size={38} />
              <span className="min-w-0 flex-1"><span className="block font-display text-[15px] font-semibold">{c.name}</span><span className="block text-xs text-ink-3">{c.members.toLocaleString()} members · posting as {user.name}</span></span>
              <ChevronDown className={cn('size-4 text-ink-3 transition-transform', pick && 'rotate-180')} />
            </button>
            {pick && (
              <div className="absolute inset-x-0 top-full z-20 mt-2 rounded-[14px] border border-line-strong bg-surface p-1.5 shadow-2xl">
                {mine.map((x) => (
                  <button key={x.id} type="button" onClick={() => { setPick(false); if (x.id !== c.id) switchTo(x.id) }} className="flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left hover:bg-surface-2">
                    <GroupTile name={x.name} size={30} /><span className="flex-1 text-sm font-semibold">{x.name}</span>{x.id === c.id && <Check className="size-4 text-gold" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {KINDS.map(({ k, I }) => (
              <button key={k} type="button" onClick={() => set(k === 'Poll' ? { kind: 'Poll', poll: d.poll ?? ['', ''] } : { kind: k })} className={cn('flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors', d.kind === k ? 'border-gold/70 bg-gold/[0.1] text-gold' : 'border-line-strong bg-surface text-ink-2 hover:border-ink-3')}><I className="size-3.5" />{k}</button>
            ))}
          </div>

          <div className={cn('mt-4 rounded-[14px] border bg-surface-2/40 p-4 transition-colors', d.text.length > POST_MAX ? 'border-red/60' : 'border-gold/50')}>
            <div className="flex gap-3">
              <Avatar name={user.name} src={user.avatar} size={36} />
              <textarea ref={ta} autoFocus value={d.text} onChange={(e) => set({ text: e.target.value })} rows={7} aria-label="Post text"
                placeholder={`Share a rate, question or update with ${c.name}…`} className="min-h-[170px] flex-1 resize-none bg-transparent pt-1.5 text-[15px] leading-relaxed outline-none placeholder:text-ink-3" />
            </div>
            <Attachments d={d} set={set} className="mt-3 pl-12" />
            <div className="relative mt-3 flex items-center gap-1 border-t border-line pt-3 text-ink-3">
              {tools.map(([I, l, f]) => <button key={l} type="button" title={l} aria-label={l} onClick={f} className="grid size-8 place-items-center rounded-md hover:bg-surface-3 hover:text-ink"><I className="size-4" /></button>)}
              {emoji && (
                <div className="absolute bottom-11 left-0 z-10 flex gap-1 rounded-[12px] border border-line-strong bg-surface p-1.5 shadow-xl">
                  {EMOJI.map((e) => <button key={e} type="button" onClick={() => insert(e)} className="grid size-8 place-items-center rounded-md text-lg hover:bg-surface-3">{e}</button>)}
                </div>
              )}
              <span className={cn('ml-auto font-mono text-xs', d.text.length > POST_MAX && 'text-red')}>{d.text.length} / {POST_MAX.toLocaleString()}</span>
            </div>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <h3 className="font-display text-[16px] font-semibold">Visibility</h3>
            <div className="mt-3 space-y-2.5">
              {([[true, Lock, 'Members only', gated ? 'Paid desk members' : 'Community members'], [false, Globe, 'Public preview', 'Teaser shown to non-members']] as const).map(([v, I, t, s]) => (
                <button key={t} type="button" onClick={() => set({ membersOnly: v })} className={cn('flex w-full items-center gap-3 rounded-[12px] border px-4 py-3 text-left transition-colors', d.membersOnly === v ? 'border-gold/60 bg-gold/[0.05]' : 'border-line hover:border-line-strong')}>
                  <I className="size-4 text-ink-3" /><span className="flex-1"><span className="block text-sm font-semibold">{t}</span><span className="block text-xs text-ink-3">{s}</span></span><Radio on={d.membersOnly === v} />
                </button>
              ))}
            </div>
          </section>
          <section className="card px-5 py-4">
            <h3 className="border-b border-line pb-3 font-display text-[16px] font-semibold">Options</h3>
            {([['Pin to top', 'Keep at top for 24h', d.pinned, (v: boolean) => set({ pinned: v })], ['Notify members', `Push to ${c.members.toLocaleString()} members`, notify, setNotify], ['Allow comments', 'Members can reply', d.comments, (v: boolean) => set({ comments: v })]] as const).map(([t, s, on, fn], i) => (
              <div key={t} className={cn('flex items-center gap-3 py-3', i > 0 && 'border-t border-line')}>
                <span className="flex-1"><span className="block text-sm font-semibold">{t}</span><span className="block text-xs text-ink-3">{s}</span></span>
                <Toggle on={on} label={t} onChange={fn} />
              </div>
            ))}
          </section>
          <Button block size="lg" icon={Send} disabled={!ready} onClick={post}>Publish post</Button>
          <Button block variant="outline" icon={Save} disabled={!d.text.trim()} onClick={() => { keepDraft(); nav(`/communities/${c.id}`) }}>Save draft</Button>
        </div>
      </div>

      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} width={440}>
        <h3 className="font-display text-[20px] font-bold">Add a link</h3>
        <form onSubmit={(e) => { e.preventDefault(); addLink() }}>
          <input autoFocus value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://" className="mt-4 h-11 w-full rounded-[10px] border border-line-strong bg-surface-2 px-3.5 text-sm outline-none focus:border-gold" />
          <div className="mt-5 grid grid-cols-2 gap-3"><Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>Cancel</Button><Button type="submit" icon={Link2}>Attach link</Button></div>
        </form>
      </Modal>
    </div>
  )
}

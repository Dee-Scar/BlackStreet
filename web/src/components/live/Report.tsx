import { useState } from 'react'
import { Flag, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { LIVE } from '@/lib/env'
import { useApp } from '@/store/app'
import { useLive } from '@/store/liveState'
import { useIsMobile } from '@/lib/device'
import { MSheet } from '@/components/mobile'
import { Button, Modal } from '@/components/ui'
import { cn } from '@/lib/utils'

const REASONS = ['Scam or fraud', 'Asking to trade outside escrow', 'Harassment or hate', 'Spam or misleading', 'Something else']

type Target = { kind: 'post' | 'community'; cid: string; pid?: string; excerpt?: string; authorId?: string; authorName?: string }

/** Pick a reason and send a report to the admins (live mode). */
export function ReportDialog({ open, onClose, target }: { open: boolean; onClose: () => void; target: Target }) {
  const mobile = useIsMobile()
  const user = useApp((s) => s.user)
  const [reason, setReason] = useState(REASONS[0]!)
  const [busy, setBusy] = useState(false)
  const send = async () => {
    setBusy(true)
    const { socialApi, errMsg } = await import('@/lib/api')
    try {
      await socialApi.report({ ...target, reason }, { name: user.name })
      onClose()
      toast.success('Report sent', { description: 'Our moderators will review it. Thanks for keeping BlackStreet safe.' })
    } catch (e) { toast.error('Report not sent', { description: errMsg(e) }) }
    setBusy(false)
  }
  const body = (
    <>
      <h3 className="font-display text-lg font-bold">Report {target.kind === 'post' ? 'this post' : 'this community'}</h3>
      <p className="mt-1 text-sm text-ink-2">Only BlackStreet moderators see reports. The person you report isn’t told who sent it.</p>
      <div className="mt-4 space-y-2">
        {REASONS.map((r) => (
          <button key={r} type="button" onClick={() => setReason(r)} className={cn('flex w-full items-center justify-between rounded-[12px] border px-4 py-3 text-left text-sm font-medium', reason === r ? 'border-gold bg-gold/[0.07] text-ink' : 'border-line text-ink-2')}>
            {r}<span className={cn('size-4 rounded-full border-2', reason === r ? 'border-gold bg-gold' : 'border-line-strong')} />
          </button>
        ))}
      </div>
      <div className="mt-5 flex justify-end gap-2.5">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="destructive" icon={Flag} loading={busy} onClick={send}>Send report</Button>
      </div>
    </>
  )
  return mobile ? <MSheet open={open} onClose={onClose}><div className="pb-2">{body}</div></MSheet> : <Modal open={open} onClose={onClose}>{body}</Modal>
}

/** Report (others' posts) and Remove (admins) buttons for a community post. Renders nothing in demo mode. */
export function PostModeration({ cid, post, className }: { cid: string; post: { id: string; text: string; author: string; authorId?: string; mine?: boolean }; className?: string }) {
  const isAdmin = useLive((s) => s.isAdmin)
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  if (!LIVE) return null
  const remove = async () => {
    setBusy(true)
    const [{ adminApi }, { errMsg }] = await Promise.all([import('@/lib/admin'), import('@/lib/api')])
    try { await adminApi.removePost(cid, post.id); toast.success('Post removed') } catch (e) { toast.error('Not removed', { description: errMsg(e) }) }
    setBusy(false); setConfirm(false)
  }
  return (
    <span className={cn('ml-auto flex items-center gap-4', className)}>
      {!post.mine && <button type="button" onClick={() => setOpen(true)} aria-label="Report post" className="flex items-center gap-1.5 hover:text-ink"><Flag className="size-4" /></button>}
      {isAdmin && !post.mine && <button type="button" onClick={() => setConfirm(true)} aria-label="Remove post (admin)" className="flex items-center gap-1.5 text-red/80 hover:text-red"><Trash2 className="size-4" /></button>}
      <ReportDialog open={open} onClose={() => setOpen(false)} target={{ kind: 'post', cid, pid: post.id, excerpt: post.text.slice(0, 300), authorId: post.authorId, authorName: post.author }} />
      <Modal open={confirm} onClose={() => setConfirm(false)} width={420}>
        <h3 className="font-display text-lg font-bold">Remove this post?</h3>
        <p className="mt-1 text-sm text-ink-2">It disappears for everyone in the community. This can’t be undone.</p>
        <p className="mt-3 line-clamp-3 rounded-[10px] bg-surface-2 p-3 text-[13px] text-ink-2">{post.text}</p>
        <div className="mt-5 flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button><Button variant="destructive" icon={Trash2} loading={busy} onClick={remove}>Remove post</Button></div>
      </Modal>
    </span>
  )
}

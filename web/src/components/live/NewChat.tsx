import { useEffect, useState } from 'react'
import { AtSign, Loader2 } from 'lucide-react'
import { Avatar } from '@/components/ui'
import { findMember, useLiveChat } from '@/store/liveChat'

/** "New message" in live mode: find a member by their @handle. */
export function LiveNewChat({ onPick }: { onPick: (uid: string) => void }) {
  const me = useLiveChat((s) => s.me)
  const [h, setH] = useState('')
  const [busy, setBusy] = useState(false)
  const [hit, setHit] = useState<{ uid: string; name: string; handle: string; avatar: string | null } | null | undefined>(undefined)

  useEffect(() => {
    const v = h.trim().replace(/^@/, '')
    setHit(undefined)
    if (v.length < 3) return
    setBusy(true)
    const t = setTimeout(() => { void findMember(v).then((p) => setHit(p)).catch(() => setHit(null)).finally(() => setBusy(false)) }, 350)
    return () => { clearTimeout(t); setBusy(false) }
  }, [h])

  return (
    <div>
      <label className="flex h-12 items-center gap-2 rounded-[14px] border border-line bg-surface-2 px-4 focus-within:border-gold/60">
        <AtSign className="size-4 text-ink-3" />
        <input autoFocus value={h} onChange={(e) => setH(e.target.value.toLowerCase())} placeholder="their handle" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
        {busy && <Loader2 className="size-4 animate-spin text-ink-3" />}
      </label>
      <div className="mt-3 min-h-[64px]">
        {hit && (hit.uid === me
          ? <p className="py-4 text-center text-sm text-ink-3">That’s you.</p>
          : (
            <button type="button" onClick={() => onPick(hit.uid)} className="flex w-full items-center gap-3 rounded-[12px] px-2 py-2.5 text-left hover:bg-surface-2 active:bg-surface-2">
              <Avatar name={hit.name} src={hit.avatar ?? undefined} size={40} />
              <span className="flex-1"><span className="block text-sm font-semibold">{hit.name}</span><span className="block text-xs text-ink-3">{hit.handle}</span></span>
              <span className="text-[13px] font-semibold text-gold">Message</span>
            </button>
          ))}
        {hit === null && <p className="py-4 text-center text-sm text-ink-3">No one on BlackStreet has that handle.</p>}
        {hit === undefined && !busy && <p className="py-4 text-center text-xs text-ink-3">Type a handle to start a private conversation.</p>}
      </div>
    </div>
  )
}

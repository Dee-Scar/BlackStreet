import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { m } from 'motion/react'
import { AtSign, Camera, Check, ChevronDown, CircleAlert, CircleCheck, FileText, Globe, Lock, Trash2, User } from 'lucide-react'
import { toast } from 'sonner'
import { useTitle } from '@/store/shell'
import { useApp } from '@/store/app'
import { Avatar } from '@/components/ui'
import { MBottomAction, MHeader, MLabel, MSheet } from '@/components/mobile'
import { cn } from '@/lib/utils'
import { mBtn } from '@/m/p2p/shared'
import { LIVE, SPARK } from '@/lib/env'

export const COUNTRIES = ['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom', 'United States', 'Canada', 'United Arab Emirates']
export const LANGUAGES = ['English', 'Pidgin', 'Yorùbá', 'Hausa', 'Igbo', 'Français']
export const ZONES = ['WAT (UTC+1)', 'GMT (UTC+0)', 'EAT (UTC+3)', 'SAST (UTC+2)', 'EST (UTC−5)', 'GST (UTC+4)']
export const BIO_MAX = 200
const TAKEN = ['@admin', '@support', '@blackstreet', '@adeola.o', '@kwame']
export const DEFAULT_BIO = 'P2P trader · Lagos · USDT and GBP corridors'

/** Shrinks a picked photo to a 256px square JPEG data URL so it fits in local storage. */
export const squarePhoto = (f: File) => new Promise<string>((ok, fail) => {
  const img = new Image()
  img.onload = () => {
    const s = Math.min(img.width, img.height), c = document.createElement('canvas')
    c.width = c.height = 256
    c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256)
    URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', 0.85))
  }
  img.onerror = () => fail(new Error('Unreadable image'))
  img.src = URL.createObjectURL(f)
})

/** Form state for M46.1 / 16.5 with validation and save. */
export function useProfileForm() {
  const user = useApp((s) => s.user)
  const setUser = useApp((s) => s.setUser)
  const init = { name: user.name, handle: user.handle, bio: user.bio ?? DEFAULT_BIO, country: user.country ?? 'Nigeria', language: user.language ?? 'English', tz: user.tz ?? 'WAT (UTC+1)', avatar: user.avatar }
  const [f, setF] = useState(init)
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }))
  const file = useRef<HTMLInputElement>(null)
  const handleErr = !/^@[a-z0-9._]{3,20}$/.test(f.handle) ? 'Use 3–20 lowercase letters, numbers, dots or underscores'
    : f.handle !== user.handle && TAKEN.includes(f.handle) ? 'That username is taken' : ''
  const nameErr = f.name.trim().length < 2 ? 'Enter at least 2 characters' : ''
  const dirty = (Object.keys(init) as (keyof typeof init)[]).some((k) => init[k] !== f[k])
  const ok = !handleErr && !nameErr && f.bio.length <= BIO_MAX
  const [saving, setSaving] = useState(false)
  const save = async (): Promise<boolean> => {
    if (!ok) return false
    const name = f.name.trim().replace(/\s+/g, ' ')
    if (LIVE) {
      setSaving(true)
      try {
        const { accountApi, errMsg } = await import('@/lib/api')
        if (f.handle !== user.handle && (await accountApi.handleTaken(f.handle))) { setSaving(false); toast.error(`${f.handle} is already taken`); return false }
        let avatar: string | null | undefined = undefined
        if (f.avatar !== user.avatar) avatar = f.avatar?.startsWith('data:') ? await accountApi.uploadAvatar(await (await fetch(f.avatar)).blob()) : f.avatar ?? null
        try {
          await accountApi.updateProfile({ name, handle: f.handle, bio: f.bio.trim(), country: f.country, language: f.language, tz: f.tz, ...(avatar !== undefined ? { avatar } : {}) })
        } catch (e) { setSaving(false); toast.error('Could not save profile', { description: errMsg(e) }); return false }
      } catch (e) { setSaving(false); toast.error('Could not save profile', { description: String((e as Error).message ?? e) }); return false }
      setSaving(false)
      toast.success('Profile updated', { description: 'Traders see the change on your offers and posts right away.' })
      return true
    }
    setUser({ name, first: name.split(' ')[0], handle: f.handle, bio: f.bio.trim(), country: f.country, language: f.language, tz: f.tz, avatar: f.avatar })
    toast.success('Profile updated', { description: 'Traders see the change on your offers and posts right away.' })
    return true
  }
  const input = (
    <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => {
      const p = e.target.files?.[0]; e.target.value = ''
      if (!p) return
      if (p.size > 8 * 1024 * 1024) return toast.error('Photo is over 8 MB')
      try { set({ avatar: await squarePhoto(p) }) } catch { toast.error('We couldn’t read that image') }
    }} />
  )
  const onHandle = (v: string) => set({ handle: '@' + v.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._]/g, '') })
  return { user, f, set, handleErr, nameErr, dirty, ok: ok && !saving, saving, save, input, pick: () => (SPARK ? void toast('Profile photos are coming soon', { description: 'Your name, @handle and bio save now.' }) : file.current?.click()), onHandle }
}

function Box({ icon: Icon, active, error, children, right }: { icon: typeof User; active?: boolean; error?: boolean; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className={cn('flex min-h-12 items-center gap-3 rounded-[14px] border bg-surface px-4 transition-colors', error ? 'border-red/60' : active ? 'border-gold/60' : 'border-line focus-within:border-gold/60')}>
      <Icon className="size-[18px] shrink-0 text-ink-3" />{children}{right}
    </div>
  )
}

/** M46.1 — Profile · Edit */
export default function MEditProfile() {
  const nav = useNavigate()
  const { user, f, set, handleErr, nameErr, dirty, ok, save, input, pick, onHandle } = useProfileForm()
  const [country, setCountry] = useState(false)
  useTitle('Edit profile')
  const done = async () => { if (await save()) nav('/profile') }

  return (
    <div>
      {input}
      <MHeader back="/profile" title="Edit profile" right={<button type="button" onClick={done} disabled={!dirty || !ok} className="h-9 rounded-[10px] bg-gold px-4 text-[14px] font-semibold text-on-gold disabled:opacity-40">Save</button>} />

      <div className="flex flex-col items-center">
        <m.button type="button" whileTap={{ scale: 0.96 }} onClick={pick} aria-label="Change photo" className="rounded-full p-1 ring-2 ring-gold/70">
          <Avatar name={f.name || user.name} src={f.avatar} size={92} />
        </m.button>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={pick} className="flex h-8 items-center gap-1.5 rounded-full border border-gold/50 bg-gold/10 px-3 text-[12.5px] font-semibold text-gold"><Camera className="size-3.5" />Change photo</button>
          <button type="button" disabled={!f.avatar} onClick={() => set({ avatar: undefined })} className="flex h-8 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-[12.5px] font-semibold text-ink-2 disabled:opacity-40"><Trash2 className="size-3.5" />Remove</button>
        </div>
      </div>

      <MLabel className="mt-5">Display name</MLabel>
      <Box icon={User} active error={!!nameErr}><input value={f.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} aria-label="Display name" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" /></Box>
      {nameErr && <p className="mt-1.5 text-xs text-red">{nameErr}</p>}

      <MLabel className="mt-4">Username</MLabel>
      <Box icon={AtSign} error={!!handleErr} right={handleErr ? <CircleAlert className="size-[18px] text-red" /> : <CircleCheck className="size-[18px] text-green" />}>
        <input value={f.handle} onChange={(e) => onHandle(e.target.value)} aria-label="Username" autoCapitalize="none" autoCorrect="off" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
      </Box>
      <p className={cn('mt-1.5 text-xs', handleErr ? 'text-red' : 'text-ink-3')}>{handleErr || `blackstreet.app/u/${f.handle.slice(1)}`}</p>

      <MLabel className="mt-4">Bio</MLabel>
      <div className="rounded-[14px] border border-line bg-surface px-4 py-3 focus-within:border-gold/60">
        <div className="flex gap-3"><FileText className="mt-0.5 size-[18px] shrink-0 text-ink-3" /><textarea value={f.bio} rows={2} onChange={(e) => set({ bio: e.target.value })} aria-label="Bio" className="min-w-0 flex-1 resize-none bg-transparent text-[15px] leading-snug outline-none" /></div>
        <p className={cn('mt-1 text-right font-mono text-[11px]', f.bio.length > BIO_MAX ? 'text-red' : 'text-ink-3')}>{f.bio.length} / {BIO_MAX}</p>
      </div>

      <MLabel className="mt-4">Country</MLabel>
      <button type="button" onClick={() => setCountry(true)} className="w-full text-left"><Box icon={Globe} right={<ChevronDown className="size-4 text-ink-3" />}><span className="flex-1 text-[15px]">{f.country}</span></Box></button>

      <div className="mt-4 flex gap-3 rounded-[14px] border border-line bg-surface-2 px-4 py-3">
        <Lock className="mt-0.5 size-4 shrink-0 text-ink-3" />
        <p className="text-xs leading-relaxed text-ink-3"><span className="block text-[13px] font-semibold text-ink-2">Legal name is locked</span>Your verified name on escrow orders comes from KYC. Contact support to change it.</p>
      </div>

      <MBottomAction>
        <button type="button" onClick={() => nav('/profile')} className={mBtn.ghost + ' bg-transparent'}>Cancel</button>
        <button type="button" onClick={done} disabled={!dirty || !ok} className={mBtn.gold}><Check className="size-[18px]" />Save changes</button>
      </MBottomAction>

      <MSheet open={country} onClose={() => setCountry(false)} title="Country">
        <div className="space-y-2">
          {COUNTRIES.map((c) => (
            <button key={c} type="button" onClick={() => { set({ country: c }); setCountry(false) }} className={cn('flex w-full items-center justify-between rounded-[12px] border px-4 py-3.5 text-left text-[15px] font-medium', f.country === c ? 'border-gold/70 bg-gold/[0.06]' : 'border-line bg-surface-2')}>{c}{f.country === c && <Check className="size-4 text-gold" />}</button>
          ))}
        </div>
      </MSheet>
    </div>
  )
}

import { useNavigate } from 'react-router-dom'
import { AtSign, Camera, Check, CircleAlert, CircleCheck, Clock, Globe, Languages, Lock, Trash2, User } from 'lucide-react'
import { useTitle } from '@/store/shell'
import { Avatar, BackLink, Button, Select, Verified } from '@/components/ui'
import { cn } from '@/lib/utils'
import { BIO_MAX, COUNTRIES, LANGUAGES, ZONES, useProfileForm } from '@/m/account/EditProfile'

const Lbl = ({ children }: { children: React.ReactNode }) => <p className="mb-2 text-[13px] font-medium text-ink-2">{children}</p>

/** 16.5 — Profile · Edit */
export default function EditProfile() {
  const nav = useNavigate()
  const { user, f, set, handleErr, nameErr, dirty, ok, save, input, pick, onHandle } = useProfileForm()
  useTitle('Edit profile', 'Update how you appear across BlackStreet')
  const done = async () => { if (await save()) nav('/profile') }

  return (
    <div>
      {input}
      <BackLink to="/profile">Back to profile</BackLink>
      <div className="split grid grid-cols-[minmax(0,1fr)_380px] gap-6">
        <section className="card self-start p-7">
          <h2 className="font-display text-[24px] font-bold">Public profile</h2>
          <p className="mt-1 text-sm text-ink-3">This is what other traders, merchants and communities see.</p>

          <div className="mt-6 flex items-center gap-6 border-y border-line py-6">
            <button type="button" onClick={pick} aria-label="Upload new photo" className="rounded-full p-1 ring-2 ring-gold/70 transition-transform hover:scale-[1.03]">
              <Avatar name={f.name || user.name} src={f.avatar} size={96} />
            </button>
            <div>
              <p className="font-display text-[15px] font-semibold">Profile photo</p>
              <p className="mt-1 text-[13px] text-ink-3">JPG or PNG, at least 400×400. Shown on offers, posts and escrow orders.</p>
              <div className="mt-3 flex gap-2.5">
                <Button size="sm" icon={Camera} onClick={pick}>Upload new photo</Button>
                <Button size="sm" variant="outline" icon={Trash2} disabled={!f.avatar} onClick={() => set({ avatar: undefined })}>Remove</Button>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <Lbl>Display name</Lbl>
              <label className={cn('flex h-11 items-center gap-3 rounded-[10px] border bg-surface-2 px-3.5', nameErr ? 'border-red/60' : 'border-gold/60')}>
                <User className="size-4 text-gold" /><input value={f.name} maxLength={40} onChange={(e) => set({ name: e.target.value })} aria-label="Display name" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
              </label>
              {nameErr && <p className="mt-1.5 text-xs text-red">{nameErr}</p>}
            </div>
            <div>
              <Lbl>Username</Lbl>
              <label className={cn('flex h-11 items-center gap-3 rounded-[10px] border bg-surface-2 px-3.5 focus-within:border-gold/60', handleErr ? 'border-red/60' : 'border-line')}>
                <AtSign className="size-4 text-ink-3" /><input value={f.handle} onChange={(e) => onHandle(e.target.value)} aria-label="Username" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
                {handleErr ? <CircleAlert className="size-4 text-red" /> : <CircleCheck className="size-4 text-green" />}
              </label>
              <p className={cn('mt-1.5 text-xs', handleErr ? 'text-red' : 'text-ink-3')}>{handleErr || `blackstreet.app/u/${f.handle.slice(1)}`}</p>
            </div>
          </div>

          <div className="mt-4">
            <Lbl>Bio</Lbl>
            <div className="rounded-[10px] border border-line bg-surface-2 px-3.5 py-3 focus-within:border-gold/60">
              <textarea value={f.bio} rows={3} onChange={(e) => set({ bio: e.target.value })} aria-label="Bio" className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none" />
              <p className={cn('text-right font-mono text-[11px]', f.bio.length > BIO_MAX ? 'text-red' : 'text-ink-3')}>{f.bio.length} / {BIO_MAX}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-4">
            <div><Lbl>Country</Lbl><Select value={f.country} onChange={(v) => set({ country: v })} options={COUNTRIES} icon={Globe} /></div>
            <div><Lbl>Language</Lbl><Select value={f.language} onChange={(v) => set({ language: v })} options={LANGUAGES} icon={Languages} /></div>
            <div><Lbl>Time zone</Lbl><Select value={f.tz} onChange={(v) => set({ tz: v })} options={ZONES} icon={Clock} /></div>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <h3 className="font-display text-[16px] font-semibold">How you appear</h3>
            <div className="mt-3 flex items-center gap-3 rounded-[12px] bg-surface-2 px-4 py-3">
              <Avatar name={f.name || user.name} src={f.avatar} size={42} />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate font-display text-[15px] font-semibold">{f.name.trim() || user.name}{user.tier >= 2 && <Verified compact />}</p>
                <p className="truncate text-xs text-ink-3">{f.handle} · Tier {user.tier} · {f.country}</p>
              </div>
            </div>
            {f.bio.trim() && <p className="mt-3 text-[13px] leading-relaxed text-ink-2">{f.bio}</p>}
          </section>
          <div className="flex gap-3 rounded-[14px] border border-line bg-surface-2 p-4">
            <Lock className="mt-0.5 size-4 shrink-0 text-ink-3" />
            <div><p className="font-display text-[14px] font-semibold">Legal name is locked</p><p className="mt-1 text-[13px] leading-relaxed text-ink-3">The name shown on escrow orders and payouts comes from your verified ID. Contact support to change it.</p></div>
          </div>
          <Button block size="lg" icon={Check} disabled={!dirty || !ok} onClick={done}>Save changes</Button>
          <Button block variant="outline" onClick={() => nav('/profile')}>Cancel</Button>
        </div>
      </div>
    </div>
  )
}

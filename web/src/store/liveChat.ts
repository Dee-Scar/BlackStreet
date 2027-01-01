import { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import type { Msg, Thread } from '@/data/messages'

/*
 * Real one-to-one messaging on Firestore (live mode only).
 * In the UI a conversation is keyed by the OTHER person's uid, which is also what
 * message notifications deep-link to (/messages?t=<uid>). The Firestore thread id
 * is the two uids sorted and joined with "_" (see firestore.rules).
 */

type Person = { uid: string; name: string; handle: string; avatar?: string; verified?: boolean }
type Raw = { tid: string; other: string; lastText: string; lastAt: number; lastFrom?: string; unread: number }

type Support = { lastText: string; lastAt: number; lastFrom: 'user' | 'staff'; unreadUser: number }

type S = {
  me: string | null
  /** my support conversation with the BlackStreet team (support/{me}) */
  support: Support | null
  raw: Raw[]
  people: Record<string, Person>
  msgs: Record<string, Msg[]>
  loaded: boolean
  /** the conversation currently on screen */
  active: string | null
}

export const useLiveChat = create<S>()(() => ({ me: null, support: null, raw: [], people: {}, msgs: {}, loaded: false, active: null }))

const hhmm = (ms: number) => new Date(ms).toTimeString().slice(0, 5)
const when = (ms: number) => {
  const d = Date.now() - ms
  if (d < 60_000) return 'now'
  if (d < 3_600_000) return `${Math.floor(d / 60_000)}m`
  if (d < 86_400_000) return `${Math.floor(d / 3_600_000)}h`
  if (d < 172_800_000) return 'Yesterday'
  return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

const supportThread = (sp: Support | null): Thread => ({
  id: 'support', name: 'BlackStreet Support', kind: 'Support', verified: true,
  preview: sp?.lastText ? `${sp.lastFrom === 'user' ? 'You: ' : ''}${sp.lastText}` : 'Message our team — we usually reply within a day',
  when: sp?.lastAt ? when(sp.lastAt) : '', unread: sp?.unreadUser ?? 0, tag: 'Support', tagTone: 'blue',
  messages: [{ id: 's', from: 'system', text: 'This chat goes straight to the BlackStreet team. We never ask for your password, PIN or 2FA codes.', at: '' }],
})
export const SUPPORT_THREAD: Thread = supportThread(null)

async function fb() {
  const [fs, f, api] = await Promise.all([import('firebase/firestore'), import('@/lib/firebase'), import('@/lib/api')])
  return { ...fs, ...f, ...api }
}

async function loadPeople(uids: string[]) {
  const have = useLiveChat.getState().people
  const need = uids.filter((u) => u && !have[u])
  if (!need.length) return
  const { doc, getDoc, db } = await fb()
  const got = await Promise.all(need.map(async (uid) => {
    const p = await getDoc(doc(db, 'profiles', uid)).catch(() => null)
    const d = p?.data()
    return { uid, name: d?.name ?? 'BlackStreet user', handle: d?.handle ?? '', avatar: d?.avatar ?? undefined, verified: (d?.tier ?? 1) >= 2 } as Person
  }))
  useLiveChat.setState((s) => ({ people: { ...s.people, ...Object.fromEntries(got.map((p) => [p.uid, p])) } }))
}

let inboxOff: (() => void) | null = null
let supportOff: (() => void) | null = null
let inboxUid: string | null = null

/** Subscribes to the signed-in user's conversations (once, shared by every screen). */
function ensureInbox() {
  void (async () => {
    const { auth, db, collection, doc, query, where, orderBy, limit, onSnapshot } = await fb()
    const me = auth.currentUser?.uid ?? null
    if (me === inboxUid && inboxOff) return
    inboxOff?.(); inboxOff = null; supportOff?.(); supportOff = null; inboxUid = me
    useLiveChat.setState({ me, support: null, raw: [], msgs: {}, loaded: false })
    if (!me) return
    supportOff = onSnapshot(doc(db, 'support', me), (d) => {
      const x = d.data()
      useLiveChat.setState({ support: x ? { lastText: x.lastText ?? '', lastAt: x.lastAt ?? 0, lastFrom: x.lastFrom ?? 'user', unreadUser: x.unreadUser ?? 0 } : null })
    }, () => undefined)
    inboxOff = onSnapshot(query(collection(db, 'threads'), where('members', 'array-contains', me), orderBy('lastAt', 'desc'), limit(100)), (snap) => {
      const raw: Raw[] = snap.docs.map((d) => {
        const x = d.data()
        const other = (x.members as string[]).find((m) => m !== me) ?? me
        return { tid: d.id, other, lastText: x.lastText ?? '', lastAt: x.lastAt ?? 0, lastFrom: x.lastFrom, unread: x.unread?.[me] ?? 0 }
      })
      useLiveChat.setState({ raw, loaded: true })
      void loadPeople(raw.map((r) => r.other))
    }, (e) => { console.warn('[live] inbox listener failed', e); useLiveChat.setState({ loaded: true }) })
  })()
}

const toThread = (r: Raw | undefined, p: Person | undefined, uid: string, me: string | null): Thread => ({
  id: uid,
  avatar: p?.avatar,
  name: p?.name ?? (p === undefined ? 'Loading…' : 'BlackStreet user'),
  kind: 'Orders',
  verified: p?.verified,
  preview: r?.lastText ? `${r.lastFrom === me ? 'You: ' : ''}${r.lastText}` : 'Start the conversation',
  when: r?.lastAt ? when(r.lastAt) : 'now',
  unread: r?.unread ?? 0,
  tag: p?.handle || 'Member',
  tagTone: 'neutral',
  messages: [{ id: 's', from: 'system', text: `Messages are private between you and ${p?.name ?? 'this member'}. Keep every deal on BlackStreet.`, at: '' }],
})

/** The inbox, mapped into the UI's Thread shape. `extraId` is a person you are about to message. */
export function useLiveInbox(extraId?: string | null) {
  const { raw, people, me, loaded, support } = useLiveChat()
  useEffect(() => { ensureInbox() }, [])
  useEffect(() => { if (extraId && extraId !== 'support') void loadPeople([extraId]) }, [extraId])
  const all = useMemo(() => {
    const list = raw.filter((r) => r.lastText).map((r) => toThread(r, people[r.other], r.other, me))
    if (extraId && extraId !== 'support' && extraId !== me && !list.some((t) => t.id === extraId)) list.unshift(toThread(undefined, people[extraId], extraId, me))
    return [...list, supportThread(support)]
  }, [raw, people, me, extraId, support])
  return { all, loaded }
}

/** Live messages for one conversation (keyed by the other person's uid). */
export function useLiveMessages(other: string | undefined) {
  const me = useLiveChat((s) => s.me)
  const r = useLiveChat((s) => s.raw.find((x) => x.other === other))
  const msgs = useLiveChat((s) => (other ? s.msgs[other] : undefined))
  const tid = r?.tid
  const supportUnread = useLiveChat((s) => (other === 'support' ? s.support?.unreadUser ?? 0 : 0))
  // Support conversation: support/{me}/messages
  useEffect(() => {
    if (other !== 'support' || !me) return
    let off: (() => void) | undefined
    let dead = false
    void (async () => {
      const { db, collection, query, orderBy, limitToLast, onSnapshot, supportApi } = await fb()
      if (dead) return
      off = onSnapshot(query(collection(db, 'support', me, 'messages'), orderBy('at', 'asc'), limitToLast(300)), (snap) => {
        const list: Msg[] = snap.docs.map((d) => {
          const x = d.data({ serverTimestamps: 'estimate' })
          return { id: d.id, from: x.from === 'user' ? 'me' : 'them', text: x.text ?? '', at: hhmm(x.at?.toMillis?.() ?? Date.now()) }
        })
        useLiveChat.setState((s) => ({ msgs: { ...s.msgs, support: list } }))
      }, (e) => console.warn('[live] support listener failed', e))
      void supportApi.markRead()
    })()
    return () => { dead = true; off?.() }
  }, [other, me])
  useEffect(() => { if (other === 'support' && supportUnread) void fb().then(({ supportApi }) => supportApi.markRead()) }, [other, supportUnread])
  useEffect(() => {
    if (!tid || !other) return
    let off: (() => void) | undefined
    let dead = false
    void (async () => {
      const { db, collection, query, orderBy, limitToLast, onSnapshot, socialApi } = await fb()
      if (dead) return
      off = onSnapshot(query(collection(db, 'threads', tid, 'messages'), orderBy('at', 'asc'), limitToLast(300)), (snap) => {
        const mine = useLiveChat.getState().me
        const list: Msg[] = snap.docs.map((d) => {
          const x = d.data({ serverTimestamps: 'estimate' })
          const at = x.at?.toMillis?.() ?? Date.now()
          return { id: d.id, from: x.from === mine ? 'me' : 'them', text: x.text ?? '', at: hhmm(at), url: x.attachment?.url }
        })
        useLiveChat.setState((s) => ({ msgs: { ...s.msgs, [other]: list } }))
      }, (e) => console.warn('[live] messages listener failed', e))
      void socialApi.markThreadRead(tid)
    })()
    return () => { dead = true; off?.() }
  }, [tid, other])
  // keep the unread counter at zero while the conversation is open
  useEffect(() => { if (tid && r?.unread) void fb().then(({ socialApi }) => socialApi.markThreadRead(tid)) }, [tid, r?.unread])
  return { msgs: msgs ?? [], me }
}

/** Sends a message to another member, creating the conversation on first send. */
export async function liveSend(other: string, text: string) {
  if (other === 'support') {
    const [{ supportApi, errMsg }, { useApp }] = await Promise.all([fb(), import('@/store/app')])
    const u = useApp.getState().user
    try { await supportApi.send(text, { name: u.name, handle: u.handle }) } catch (e) {
      const { toast } = await import('sonner'); toast.error('Message not sent', { description: errMsg(e) }); throw e
    }
    return
  }
  const { socialApi, errMsg } = await fb()
  try {
    const tid = await socialApi.openThread(other)
    await socialApi.send(tid, text.slice(0, 2000))
  } catch (e) {
    const { toast } = await import('sonner')
    toast.error('Message not sent', { description: errMsg(e) })
    throw e
  }
}

/** Finds a member by @handle for "New message". */
export async function findMember(handle: string) {
  const { walletApi } = await fb()
  const h = handle.trim().replace(/^@/, '').toLowerCase()
  if (!/^[a-z0-9._]{3,20}$/.test(h)) return null
  const p = await walletApi.lookupHandle(h)
  if (p) useLiveChat.setState((s) => ({ people: { ...s.people, [p.uid]: { uid: p.uid, name: p.name, handle: p.handle, avatar: p.avatar ?? undefined } } }))
  return p
}

/** Total unread across conversations (for the nav badge). */
export const useLiveUnread = () => {
  useEffect(() => { ensureInbox() }, [])
  return useLiveChat((s) => s.raw.reduce((a, r) => a + (r.lastText ? r.unread : 0), 0) + (s.support?.unreadUser ?? 0))
}

const NO_TYPING = null as string | null
/**
 * Same shape as the demo chat store (useChat) so the Messages screens can swap sources:
 * extra = live messages per conversation, send = real send, open = start listening.
 */
export function useChatLive() {
  useEffect(() => { ensureInbox() }, [])
  const active = useLiveChat((s) => s.active)
  useLiveMessages(active ?? undefined)
  const extra = useLiveChat((s) => s.msgs)
  return {
    extra,
    read: {} as Record<string, boolean>,
    typing: NO_TYPING,
    send: (id: string, text: string) => { void liveSend(id, text).catch(() => undefined) },
    open: (id: string) => useLiveChat.setState({ active: id }),
  }
}

/** Uploads a file (max 8 MB) and sends it as an attachment message. */
export async function liveAttach(other: string, f: File) {
  if (other === 'support') { const { toast } = await import('sonner'); toast('Attachments to support are coming soon', { description: 'Describe the issue in a message for now.' }); return }
  const { toast } = await import('sonner')
  const { SPARK } = await import('@/lib/env')
  if (SPARK) { toast('Attachments are coming soon', { description: 'Text messages send now.' }); return }
  if (f.size > 8 * 1024 * 1024) { toast.error('File too large', { description: 'Attachments can be up to 8 MB.' }); return }
  const { socialApi, accountApi, errMsg } = await fb()
  const id = toast.loading('Uploading ' + f.name + '…')
  try {
    const { url } = await accountApi.uploadFile(f, f.name)
    const tid = await socialApi.openThread(other)
    await socialApi.send(tid, '📎 ' + f.name.slice(0, 120), { name: f.name, url })
    toast.success('Attachment sent', { id })
  } catch (e) { toast.error('Attachment not sent', { id, description: errMsg(e) }) }
}

/** Closes chat listeners and clears cached conversations (called on sign-out). */
export function resetLiveChat() {
  inboxOff?.(); inboxOff = null; supportOff?.(); supportOff = null; inboxUid = null
  useLiveChat.setState({ me: null, support: null, raw: [], people: {}, msgs: {}, loaded: false, active: null })
}

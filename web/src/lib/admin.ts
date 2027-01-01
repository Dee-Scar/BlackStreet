import {
  collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, updateDoc, writeBatch, increment, deleteDoc, addDoc, where,
} from 'firebase/firestore'
import { auth, db } from './firebase'

/*
 * Admin actions (free plan: straight from the browser). Every call is checked by
 * firestore.rules: only accounts listed in admins/{uid} get past isAdmin().
 */

export type AdminUser = {
  uid: string; name: string; handle: string; email: string; phone: string; tier: number; kyc: string
  createdAt: number; lastSeen: number; suspended: boolean; suspendReason?: string; admin: boolean
}
export type Report = {
  id: string; kind: 'post' | 'community'; cid: string; pid?: string; excerpt?: string; authorId?: string; authorName?: string
  reason?: string; by: string; byName: string; at: number; status: 'open' | 'removed' | 'dismissed'
}
export type Announcement = { id: string; title: string; body: string; to?: string; kind: string; audience: string; count: number; at: number; by: string }
export type SupportChat = { uid: string; name: string; handle: string; lastText: string; lastAt: number; lastFrom: 'user' | 'staff'; unreadStaff: number; status: 'open' | 'closed' }

const ms = (v: unknown): number => (typeof v === 'number' ? v : (v as { toMillis?: () => number })?.toMillis?.() ?? 0)

export const adminApi = {
  /** Is the signed-in account an admin? */
  async isAdmin() {
    const uid = auth.currentUser?.uid
    if (!uid) return false
    return (await getDoc(doc(db, 'admins', uid)).catch(() => null))?.exists() ?? false
  },

  async users(): Promise<AdminUser[]> {
    const [u, a] = await Promise.all([
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(2000))),
      getDocs(collection(db, 'admins')).catch(() => null),
    ])
    const admins = new Set(a?.docs.map((d) => d.id) ?? [])
    return u.docs.map((d) => {
      const x = d.data()
      return {
        uid: d.id, name: x.name ?? '', handle: x.handle ?? '', email: x.email ?? '', phone: x.phone ?? '', tier: x.tier ?? 1, kyc: x.kyc ?? 'none',
        createdAt: ms(x.createdAt), lastSeen: ms(x.lastSeen), suspended: !!x.suspended, suspendReason: x.suspendReason, admin: admins.has(d.id),
      }
    })
  },

  suspend: (uid: string, reason: string) => updateDoc(doc(db, 'users', uid), { suspended: true, suspendedAt: Date.now(), suspendReason: reason.slice(0, 200) || 'Breach of community rules' }),
  reinstate: (uid: string) => updateDoc(doc(db, 'users', uid), { suspended: false, suspendedAt: Date.now(), suspendReason: '' }),

  /** Sends a notification to each uid (batched, 450 per commit) and logs it. */
  async announce(n: { title: string; body: string; to?: string; kind: string }, uids: string[], audience: string) {
    const note = { kind: n.kind, title: n.title.slice(0, 80), body: n.body.slice(0, 500), ...(n.to ? { to: n.to.slice(0, 200) } : {}), at: Date.now(), read: false, from: 'admin' }
    for (let i = 0; i < uids.length; i += 450) {
      const b = writeBatch(db)
      uids.slice(i, i + 450).forEach((uid) => b.set(doc(collection(db, 'users', uid, 'notifications')), note))
      await b.commit()
    }
    await addDoc(collection(db, 'announcements'), { title: note.title, body: note.body, ...(n.to ? { to: n.to } : {}), kind: n.kind, audience, count: uids.length, at: Date.now(), by: auth.currentUser!.uid })
  },
  async announcements(): Promise<Announcement[]> {
    const s = await getDocs(query(collection(db, 'announcements'), orderBy('at', 'desc'), limit(50)))
    return s.docs.map((d) => ({ ...(d.data() as Omit<Announcement, 'id'>), id: d.id }))
  },
  async findHandle(h: string) {
    const key = h.trim().replace(/^@/, '').toLowerCase()
    if (!/^[a-z0-9._]{3,20}$/.test(key)) return null
    const s = await getDoc(doc(db, 'handles', key))
    return s.exists() ? (s.get('uid') as string) : null
  },

  async reports(status: 'open' | 'closed'): Promise<Report[]> {
    const q = status === 'open'
      ? query(collection(db, 'reports'), where('status', '==', 'open'), limit(200))
      : query(collection(db, 'reports'), where('status', 'in', ['removed', 'dismissed']), limit(200))
    const s = await getDocs(q)
    return s.docs.map((d) => ({ ...(d.data() as Omit<Report, 'id' | 'at'>), id: d.id, at: ms(d.get('at')) })).sort((a, b) => b.at - a.at)
  },
  resolve: (id: string, status: 'removed' | 'dismissed') => updateDoc(doc(db, 'reports', id), { status, resolvedBy: auth.currentUser!.uid, resolvedAt: Date.now() }),
  removePost: (cid: string, pid: string) => deleteDoc(doc(db, 'communities', cid, 'posts', pid)),

  async stats() {
    const s = await getDoc(doc(db, 'stats', 'global')).catch(() => null)
    return { messages: (s?.get('messages') as number) ?? 0, posts: (s?.get('posts') as number) ?? 0 }
  },

  /* Support inbox */
  async sendSupport(uid: string, text: string) {
    const b = writeBatch(db)
    b.set(doc(collection(db, 'support', uid, 'messages')), { from: 'staff', by: auth.currentUser!.uid, text: text.slice(0, 2000), at: serverTimestamp() })
    b.update(doc(db, 'support', uid), { lastText: text.slice(0, 140), lastAt: Date.now(), lastFrom: 'staff', unreadUser: increment(1), unreadStaff: 0, status: 'open' })
    await b.commit()
  },
  markSupportRead: (uid: string) => updateDoc(doc(db, 'support', uid), { unreadStaff: 0 }).catch(() => undefined),
  setSupportStatus: (uid: string, status: 'open' | 'closed') => updateDoc(doc(db, 'support', uid), { status }),
}

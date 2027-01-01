import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut as fbSignOut, sendEmailVerification, sendPasswordResetEmail,
  confirmPasswordReset, verifyPasswordResetCode, updateProfile as fbUpdateProfile, getMultiFactorResolver, multiFactor,
  TotpMultiFactorGenerator, TotpSecret, EmailAuthProvider, reauthenticateWithCredential, updatePassword, GoogleAuthProvider, signInWithPopup, type MultiFactorResolver, type User as FbUser,
} from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'
import { doc, setDoc, updateDoc, deleteDoc, addDoc, collection, serverTimestamp, getDoc, writeBatch, runTransaction, increment } from 'firebase/firestore'
import { ref as sref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { auth, db, fns, storage, LIVE } from './firebase'
import { SPARK } from './env'

/* ───────────────────────── Errors ───────────────────────── */

const AUTH_MSG: Record<string, string> = {
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Email or password is incorrect.',
  'auth/user-not-found': 'No account uses that email.',
  'auth/email-already-in-use': 'An account already uses this email. Log in instead.',
  'auth/weak-password': 'Use at least 8 characters for your password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/invalid-verification-code': 'That code is wrong or has expired.',
  'auth/expired-action-code': 'This link has expired. Request a new one.',
  'auth/invalid-action-code': 'This link is invalid or was already used.',
  'auth/requires-recent-login': 'For your security, log out and log in again, then retry.',
  'auth/operation-not-allowed': 'This sign-in method is not enabled for the project yet.',
  'auth/admin-restricted-operation': 'Two-factor authentication needs Identity Platform enabled on the Firebase project.',
  'auth/unverified-email': 'Verify your email address first.',
}

/** Human message from any Firebase / callable error. */
export function errMsg(e: unknown): string {
  const err = e as { code?: string; message?: string }
  if (err?.code && AUTH_MSG[err.code]) return AUTH_MSG[err.code]!
  if (err?.code?.startsWith('functions/')) {
    if (err.code === 'functions/internal') return 'Something went wrong on our side. Please try again.'
    if (err.code === 'functions/unavailable' && !err.message) return 'Service unavailable. Try again shortly.'
    return err.message || 'Request failed.'
  }
  if (err?.code === 'permission-denied') return 'You do not have access to do that.'
  return err?.message?.replace(/^Firebase: /, '').replace(/\s*\(.*\)\.?$/, '') || 'Something went wrong.'
}

function fn<I, O>(name: string) {
  return async (data: I): Promise<O> => (await httpsCallable<I, O>(fns, name)(data)).data
}

/* ───────────────────────── Auth ───────────────────────── */

let pendingMfa: MultiFactorResolver | null = null

export const authApi = {
  async signUp(p: { name: string; email: string; phone: string; password: string }) {
    const cred = await createUserWithEmailAndPassword(auth, p.email.trim(), p.password)
    await fbUpdateProfile(cred.user, { displayName: p.name }).catch(() => undefined)
    await createProfile({ name: p.name, phone: p.phone })
    await sendEmailVerification(cred.user, { url: `${location.origin}/verify-email` }).catch(() => undefined)
    return cred.user
  },
  /** Returns 'mfa' when a second factor is needed (then call verifyMfa). */
  async signIn(email: string, password: string): Promise<'ok' | 'mfa'> {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
      await ensureProfile(cred.user)
      return 'ok'
    } catch (e) {
      if ((e as { code?: string }).code === 'auth/multi-factor-auth-required') {
        pendingMfa = getMultiFactorResolver(auth, e as Parameters<typeof getMultiFactorResolver>[1])
        return 'mfa'
      }
      throw e
    }
  },
  async google(): Promise<'ok' | 'mfa'> {
    try {
      const cred = await signInWithPopup(auth, new GoogleAuthProvider())
      await ensureProfile(cred.user)
      return 'ok'
    } catch (e) {
      if ((e as { code?: string }).code === 'auth/multi-factor-auth-required') { pendingMfa = getMultiFactorResolver(auth, e as Parameters<typeof getMultiFactorResolver>[1]); return 'mfa' }
      throw e
    }
  },
  hasPendingMfa: () => !!pendingMfa,
  async verifyMfa(code: string) {
    if (!pendingMfa) throw new Error('Your sign-in session expired. Log in again.')
    const hint = pendingMfa.hints.find((h) => h.factorId === TotpMultiFactorGenerator.FACTOR_ID) ?? pendingMfa.hints[0]!
    const cred = await pendingMfa.resolveSignIn(TotpMultiFactorGenerator.assertionForSignIn(hint.uid, code))
    pendingMfa = null
    await ensureProfile(cred.user)
  },
  signOut: () => fbSignOut(auth),
  resendVerification: () => (auth.currentUser ? sendEmailVerification(auth.currentUser, { url: `${location.origin}/verify-email` }) : Promise.resolve()),
  async checkVerified() {
    if (!auth.currentUser) return false
    await auth.currentUser.reload()
    if (auth.currentUser.emailVerified) await auth.currentUser.getIdToken(true) // refresh claims for callables
    return auth.currentUser.emailVerified
  },
  /** Change password: re-check the current one, then set the new one. */
  async changePassword(current: string, next: string) {
    const u = auth.currentUser
    if (!u?.email) throw new Error('You are not signed in.')
    if (!u.providerData.some((p) => p.providerId === 'password')) throw new Error('You sign in with Google, so there is no BlackStreet password to change.')
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current))
    await updatePassword(u, next)
  },
  sendReset: (email: string) => sendPasswordResetEmail(auth, email.trim(), { url: `${location.origin}/login` }),
  checkResetCode: (code: string) => verifyPasswordResetCode(auth, code),
  confirmReset: (code: string, password: string) => confirmPasswordReset(auth, code, password),

  /* TOTP two-factor (needs Identity Platform enabled on the Firebase project). */
  async startTotp() {
    const u = auth.currentUser!
    const session = await multiFactor(u).getSession()
    const secret = await TotpMultiFactorGenerator.generateSecret(session)
    return { secret, key: secret.secretKey, uri: secret.generateQrCodeUrl(u.email ?? 'BlackStreet', 'BlackStreet') }
  },
  async finishTotp(secret: TotpSecret, code: string) {
    await multiFactor(auth.currentUser!).enroll(TotpMultiFactorGenerator.assertionForEnrollment(secret, code), 'Authenticator app')
  },
  async disableTotp() {
    const mf = multiFactor(auth.currentUser!)
    for (const f of mf.enrolledFactors) await mf.unenroll(f)
  },
  totpEnrolled: () => !!auth.currentUser && multiFactor(auth.currentUser).enrolledFactors.length > 0,
}

/** Accounts created before the profile callable existed (or interrupted sign-ups) get one now. */
async function ensureProfile(u: FbUser) {
  const snap = await getDoc(doc(db, 'users', u.uid))
  if (!snap.exists()) await createProfile({ name: u.displayName || u.email?.split('@')[0] || 'Trader', phone: '' })
}

/* Free plan (no Cloud Functions): the client writes the account documents itself.
 * firestore.rules pins every sensitive field (tier 1, kyc none, no PIN, own email,
 * handle owned in the same write), so this is as safe as the callable. */
const HANDLE = /^[a-z0-9._]{3,20}$/
const RESERVED = new Set(['admin', 'support', 'blackstreet', 'help', 'security', 'moderator', 'official', 'root'])
const bare = (h: string) => h.trim().toLowerCase().replace(/^@/, '')
const card = (p: Record<string, unknown>) => ({ name: p.name, first: p.first, handle: p.handle, tier: p.tier ?? 1, avatar: p.avatar ?? null, bio: p.bio ?? null, country: p.country ?? null, kyc: p.kyc ?? 'none' })

/** The welcome notification every new account gets (free plan: written with the profile; the rules allow only this one, only at signup). */
export const welcomeNote = (first: string) => ({
  kind: 'success',
  title: `Welcome to BlackStreet, ${first} 👋`.slice(0, 80),
  body: 'Your account is ready. Join a community, follow live crypto prices and message other traders. Payments and P2P escrow are coming soon.',
  to: '/communities',
  at: Date.now(),
  read: false,
})

async function createProfile(p: { name: string; phone: string }) {
  if (!SPARK) return fn<{ name: string; phone: string }, { handle: string }>('createProfile')(p)
  const u = auth.currentUser!
  const name = p.name.trim().slice(0, 80) || 'Trader'
  const first = name.split(/\s+/)[0] ?? name
  const seed = bare(first).replace(/[^a-z0-9._]/g, '').slice(0, 16) || 'trader'
  return runTransaction(db, async (t) => {
    const me = await t.get(doc(db, 'users', u.uid))
    if (me.exists()) return { handle: me.get('handle') as string }
    let handle = seed.length >= 3 ? seed : seed + '000'.slice(seed.length)
    for (let i = 0; i < 8; i++) {
      if (!RESERVED.has(handle) && !(await t.get(doc(db, 'handles', handle))).exists()) break
      handle = seed.slice(0, 14) + Math.floor(Math.random() * 9000 + 1000)
    }
    const profile = { name, first, handle: '@' + handle, email: u.email ?? '', phone: p.phone.slice(0, 24), tier: 1, kyc: 'none', pinSet: false, twoFA: false, focus: [], extras: [], prefs: {}, joined: [], following: [], onboarded: false, createdAt: Date.now() }
    t.set(doc(db, 'users', u.uid), profile)
    t.set(doc(db, 'profiles', u.uid), card(profile))
    t.set(doc(db, 'handles', handle), { uid: u.uid })
    t.set(doc(db, 'users', u.uid, 'notifications', 'welcome'), welcomeNote(first))
    return { handle: '@' + handle }
  })
}

type ProfilePatch = { name?: string; handle?: string; bio?: string; country?: string; avatar?: string | null; language?: string; tz?: string }
async function updateProfileClient(d: ProfilePatch) {
  const uid = auth.currentUser!.uid
  const patch: Record<string, unknown> = {}
  if (d.name !== undefined) {
    const name = d.name.trim().slice(0, 80)
    if (name.length < 2) throw new Error('Display name is too short.')
    patch.name = name; patch.first = name.split(/\s+/)[0]
  }
  if (d.bio !== undefined) patch.bio = String(d.bio).slice(0, 200)
  if (d.country !== undefined) patch.country = String(d.country).slice(0, 60)
  if (d.language !== undefined) patch.language = String(d.language).slice(0, 40)
  if (d.tz !== undefined) patch.tz = String(d.tz).slice(0, 60)
  if (d.avatar !== undefined) throw new Error('Photo uploads are coming soon.')
  await runTransaction(db, async (t) => {
    const me = await t.get(doc(db, 'users', uid))
    if (!me.exists()) throw new Error('Finish creating your account first.')
    let oldKey: string | null = null
    if (d.handle !== undefined) {
      const h = bare(d.handle)
      if (!HANDLE.test(h)) throw new Error('3–20 characters: lowercase letters, numbers, dots or underscores.')
      const old = bare(me.get('handle') ?? '')
      if (h !== old) {
        const owner = await t.get(doc(db, 'handles', h))
        if (RESERVED.has(h) || (owner.exists() && owner.get('uid') !== uid)) throw new Error('@' + h + ' is already taken.')
        t.set(doc(db, 'handles', h), { uid })
        oldKey = old || null
        patch.handle = '@' + h
      }
    }
    t.update(doc(db, 'users', uid), patch)
    t.set(doc(db, 'profiles', uid), card({ ...me.data(), ...patch }))
    if (oldKey) t.delete(doc(db, 'handles', oldKey))
  })
  if (patch.name) await fbUpdateProfile(auth.currentUser!, { displayName: patch.name as string }).catch(() => undefined)
  return { ok: true as const }
}

/* ───────────────────────── Account ───────────────────────── */

export const accountApi = {
  updateProfile: (d: ProfilePatch) => (SPARK ? updateProfileClient(d) : fn<ProfilePatch, { ok: true }>('updateProfile')(d)),
  setPin: fn<{ pin: string; current?: string }, { ok: true }>('setPin'),
  submitKyc: fn<Record<string, string | undefined>, { status: 'approved' | 'review' | 'rejected'; reason?: string; tier?: number }>('submitKyc'),
  /** Whitelisted preference fields on users/{uid}. */
  savePrefs: (p: Partial<Record<'prefs' | 'joined' | 'following' | 'focus' | 'extras' | 'onboarded' | 'appearance', unknown>>) =>
    updateDoc(doc(db, 'users', auth.currentUser!.uid), p),
  async uploadAvatar(blob: Blob) {
    const r = sref(storage, `avatars/${auth.currentUser!.uid}/${Date.now()}.jpg`)
    await uploadBytes(r, blob, { contentType: 'image/jpeg', cacheControl: 'public,max-age=31536000' })
    return getDownloadURL(r)
  },
  async uploadFile(file: Blob, name: string, folder: 'uploads' | 'kyc' = 'uploads') {
    const path = `${folder}/${auth.currentUser!.uid}/${Date.now()}-${name.replace(/[^\w.-]/g, '_').slice(-60)}`
    const r = sref(storage, path)
    await uploadBytes(r, file, { contentType: file.type || 'application/octet-stream' })
    return { path, url: folder === 'kyc' ? '' : await getDownloadURL(r) }
  },
  handleTaken: async (h: string) => {
    const s = await getDoc(doc(db, 'handles', h.replace(/^@/, '').toLowerCase()))
    return s.exists() && s.get('uid') !== auth.currentUser?.uid
  },
}

/* ───────────────────────── Wallet ───────────────────────── */

export type Bank = { name: string; code: string }
export const walletApi = {
  depositInit: fn<{ amount: number; callbackUrl: string }, { url: string; reference: string }>('depositInit'),
  depositVerify: fn<{ reference: string }, { status: string; amount: number }>('depositVerify'),
  listBanks: fn<Record<string, never>, { banks: Bank[] }>('listBanks'),
  resolveBank: fn<{ accountNumber: string; bankCode: string }, { accountName: string }>('resolveBank'),
  addBank: fn<{ accountNumber: string; bankCode: string; bankName: string }, { id: string; accountName: string }>('addBank'),
  removeBank: (id: string) => deleteDoc(doc(db, 'users', auth.currentUser!.uid, 'banks', id)),
  withdraw: fn<{ amount: number; bankId: string; pin?: string }, { reference: string; fee: number }>('withdraw'),
  transfer: fn<{ amount: number; handle: string; pin?: string; note?: string }, { reference: string }>('transfer'),
  lookupHandle: async (h: string) => {
    const s = await getDoc(doc(db, 'handles', h.replace(/^@/, '').toLowerCase()))
    if (!s.exists()) return null
    const p = await getDoc(doc(db, 'profiles', s.get('uid')))
    return p.exists() ? { uid: s.get('uid') as string, name: p.get('name') as string, handle: p.get('handle') as string, avatar: p.get('avatar') as string | null } : null
  },
}

/* ───────────────────────── Bills ───────────────────────── */

export type PaidBill = { id: string; status: 'completed' | 'processing' | 'failed'; token: string | null; units: string | null; amount: number; fee: number; message?: string }
export const billsApi = {
  plans: fn<{ cat: string; provider: string }, { plans: { code: string; name: string; amount: number }[] }>('billPlans'),
  verify: fn<{ cat: string; provider: string; account: string; plan?: string }, { name: string }>('billVerify'),
  pay: fn<{ cat: string; provider: string; plan?: string; account: string; amount: number; phone?: string; pin?: string }, PaidBill>('payBill'),
  saveBeneficiary: (b: Record<string, unknown>) => addDoc(collection(db, 'users', auth.currentUser!.uid, 'beneficiaries'), { ...b, at: Date.now() }),
  removeBeneficiary: (id: string) => deleteDoc(doc(db, 'users', auth.currentUser!.uid, 'beneficiaries', id)),
}

/* ───────────────────────── Notifications ───────────────────────── */

export const notesApi = {
  markRead: async (ids: string[]) => {
    const uid = auth.currentUser?.uid
    if (!uid || !ids.length) return
    const b = writeBatch(db)
    ids.slice(0, 400).forEach((id) => b.update(doc(db, 'users', uid, 'notifications', id), { read: true }))
    await b.commit()
  },
}

/* ───────────────────────── Social ───────────────────────── */

export const threadId = (a: string, b: string) => [a, b].sort().join('_')
/** Adds one to an app-wide counter for the admin dashboard. Never blocks or fails the real write. */
const bump = (k: 'messages' | 'posts') => { void setDoc(doc(db, 'stats', 'global'), { [k]: increment(1) }, { merge: true }).catch(() => undefined) }
export const socialApi = {
  async publishPost(cid: string, p: { text: string; kind: string; image?: string; file?: { name: string; url: string }; link?: string; poll?: string[]; pinned?: boolean; membersOnly?: boolean }, me: { name: string; handle: string; avatar?: string }) {
    const clean = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined))
    const ref = await addDoc(collection(db, 'communities', cid, 'posts'), { ...clean, authorId: auth.currentUser!.uid, authorName: me.name, authorHandle: me.handle, ...(me.avatar ? { authorAvatar: me.avatar } : {}), at: serverTimestamp() })
    bump('posts')
    return ref
  },
  deletePost: (cid: string, pid: string) => deleteDoc(doc(db, 'communities', cid, 'posts', pid)),
  /** Opens (or creates) the 1:1 thread with another user and returns its id. */
  async openThread(otherUid: string) {
    const me = auth.currentUser!.uid
    const tid = threadId(me, otherUid)
    const ref = doc(db, 'threads', tid)
    const snap = await getDoc(ref).catch(() => null)
    if (!snap?.exists()) await setDoc(ref, { members: [me, otherUid].sort(), unread: { [me]: 0, [otherUid]: 0 }, lastText: '', lastAt: Date.now(), createdAt: Date.now() })
    return tid
  },
  async send(tid: string, text: string, attachment?: { name: string; url: string }) {
    const me = auth.currentUser!.uid
    bump('messages')
    if (!SPARK) return addDoc(collection(db, 'threads', tid, 'messages'), { from: me, text, ...(attachment ? { attachment } : {}), at: serverTimestamp() })
    // Free plan: no onMessage trigger, so the sender bumps the preview and the other side's unread count.
    const other = tid.split('_').find((x) => x !== me) ?? me
    const b = writeBatch(db)
    const ref = doc(collection(db, 'threads', tid, 'messages'))
    b.set(ref, { from: me, text, at: serverTimestamp() })
    b.update(doc(db, 'threads', tid), { lastText: text.slice(0, 140), lastFrom: me, lastAt: Date.now(), [`unread.${other}`]: increment(1) })
    await b.commit()
    return ref
  },
  markThreadRead: (tid: string) => updateDoc(doc(db, 'threads', tid), { [`unread.${auth.currentUser!.uid}`]: 0 }).catch(() => undefined),
  /** Report a community post (or the whole community) to the admins. */
  report: (r: { kind: 'post' | 'community'; cid: string; pid?: string; excerpt?: string; authorId?: string; authorName?: string; reason?: string }, me: { name: string }) =>
    addDoc(collection(db, 'reports'), {
      ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)),
      ...(r.excerpt ? { excerpt: r.excerpt.slice(0, 300) } : {}),
      by: auth.currentUser!.uid, byName: me.name.slice(0, 80), at: serverTimestamp(), status: 'open',
    }),
}

/* ───────────────────────── Support chat (member side) ───────────────────────── */
export const supportApi = {
  async send(text: string, me: { name: string; handle: string }) {
    const uid = auth.currentUser!.uid
    const ref = doc(db, 'support', uid)
    const snap = await getDoc(ref)
    const b = writeBatch(db)
    b.set(doc(collection(db, 'support', uid, 'messages')), { from: 'user', by: uid, text: text.slice(0, 2000), at: serverTimestamp() })
    const head = { lastText: text.slice(0, 140), lastAt: Date.now(), lastFrom: 'user', status: 'open', name: (me.name || 'Member').slice(0, 80), handle: (me.handle || '').slice(0, 24) }
    if (snap.exists()) b.update(ref, { ...head, unreadStaff: increment(1) })
    else b.set(ref, { ...head, uid, unreadUser: 0, unreadStaff: 1 })
    await b.commit()
    bump('messages')
  },
  markRead: () => updateDoc(doc(db, 'support', auth.currentUser!.uid), { unreadUser: 0 }).catch(() => undefined),
}

export { LIVE }

import { multiFactor, onAuthStateChanged } from 'firebase/auth'
import { collection, doc, limit, onSnapshot, orderBy, query, updateDoc, type Unsubscribe } from 'firebase/firestore'
import { auth, db, LIVE } from '@/lib/firebase'
import { useApp, LIVE_BLANK, type Txn, type Notification, type User } from './app'
import { useServices, type Beneficiary, type BillReceipt } from './services'
import { useLive } from './liveState'
import { resetLiveChat } from './liveChat'
import { usePosts } from './posts'
import { useAdminLock } from '@/lib/adminLock'
import { resetAppLock, resetReleaseBio } from '@/lib/appLock'
import { watchPayoutLock } from '@/lib/payoutLock'

/*
 * Firestore → Zustand bridge. When the live backend is on, the app's existing
 * stores become a read-through cache of the signed-in user's server data:
 * every screen keeps reading useApp()/useServices() and updates in real time.
 */


let subs: Unsubscribe[] = []
const stop = () => { subs.forEach((u) => u()); subs = [] }

const ms = (v: unknown): number => (typeof v === 'number' ? v : (v as { toMillis?: () => number })?.toMillis?.() ?? Date.now())

export function startLiveSync() {
  if (!LIVE) return
  onAuthStateChanged(auth, (u) => {
    stop()
    useAdminLock.setState({ loaded: false, lock: null, unlocked: false })
    resetAppLock(u?.uid ?? null)
    resetReleaseBio(u?.uid ?? null)
    watchPayoutLock(u?.uid ?? null)
    if (!u) {
      resetLiveChat()
      usePosts.setState({ feeds: {} })
      useApp.setState({ ...LIVE_BLANK, authed: false })
      useServices.setState({ receipts: [], beneficiaries: [], draft: null })
      useLive.setState({ ready: true, uid: null, emailVerified: false, email: '', isAdmin: false, suspended: false, suspendReason: '' })
      return
    }
    useLive.setState({ uid: u.uid, emailVerified: u.emailVerified, email: u.email ?? '' })
    const uid = u.uid
    const fail = (what: string) => (e: Error) => console.warn(`[live] ${what} listener failed`, e)

    subs.push(onSnapshot(doc(db, 'users', uid), (s) => {
      if (!s.exists()) { useLive.setState({ ready: true }); return } // profile still being created; createProfile triggers another snapshot
      const d = s.data() as Partial<User> & { prefs?: Record<string, boolean>; joined?: string[]; following?: string[]; onboarded?: boolean; appearance?: Record<string, unknown>; suspended?: boolean; suspendReason?: string; lastSeen?: number }
      // "Last seen" for the admin dashboard, at most once an hour.
      if (Date.now() - (d.lastSeen ?? 0) > 3_600_000) void updateDoc(doc(db, 'users', uid), { lastSeen: Date.now() }).catch(() => undefined)
      const prev = useApp.getState()
      useApp.setState({
        authed: true,
        onboarded: d.onboarded ?? prev.onboarded,
        user: {
          ...prev.user,
          name: d.name ?? '', first: d.first ?? '', handle: d.handle ?? '', email: d.email ?? u.email ?? '', phone: d.phone ?? '',
          tier: (d.tier ?? 1) as User['tier'], kyc: d.kyc ?? 'none', pinSet: !!d.pinSet, twoFA: multiFactor(u).enrolledFactors.length > 0, focus: d.focus ?? [], extras: d.extras ?? [],
          bio: d.bio ?? undefined, country: d.country ?? undefined, avatar: d.avatar ?? undefined, language: d.language ?? undefined, tz: d.tz ?? undefined,
        },
        prefs: { ...prev.prefs, ...(d.prefs ?? {}) },
        joined: d.joined ?? [],
        following: d.following ?? [],
      })
      useLive.setState({ ready: true, suspended: !!d.suspended, suspendReason: d.suspendReason ?? '' })
    }, fail('profile')))

    subs.push(onSnapshot(doc(db, 'admins', uid), (s) => useLive.setState({ isAdmin: s.exists() }), () => useLive.setState({ isAdmin: false })))

    subs.push(onSnapshot(doc(db, 'wallets', uid), (s) => {
      const w = s.data()
      if (w) useApp.setState({ wallet: { available: w.available ?? 0, reserved: w.reserved ?? 0, pending: w.pending ?? 0, usdt: w.usdt ?? 0, usdtReserved: w.usdtReserved ?? 0 } })
    }, fail('wallet')))

    subs.push(onSnapshot(query(collection(db, 'users', uid, 'txns'), orderBy('at', 'desc'), limit(300)), (s) => {
      useApp.setState({ txns: s.docs.map((d) => ({ ...(d.data() as Txn), id: d.id, at: ms(d.get('at')) })) })
    }, fail('transactions')))

    subs.push(onSnapshot(query(collection(db, 'users', uid, 'notifications'), orderBy('at', 'desc'), limit(100)), (s) => {
      useApp.setState({ notifications: s.docs.map((d) => ({ ...(d.data() as Notification), id: d.id, at: ms(d.get('at')) })) })
    }, fail('notifications')))

    subs.push(onSnapshot(collection(db, 'users', uid, 'banks'), (s) => {
      useApp.setState({ bankAccounts: s.docs.map((d) => ({ id: d.id, bank: d.get('bank'), last4: d.get('last4'), isDefault: !!d.get('isDefault'), accountName: d.get('accountName') })) })
    }, fail('banks')))

    subs.push(onSnapshot(query(collection(db, 'users', uid, 'beneficiaries'), orderBy('at', 'desc')), (s) => {
      useServices.setState({ beneficiaries: s.docs.map((d) => ({ ...(d.data() as Beneficiary), id: d.id })) })
    }, fail('beneficiaries')))

    subs.push(onSnapshot(query(collection(db, 'users', uid, 'receipts'), orderBy('at', 'desc'), limit(100)), (s) => {
      useServices.setState({ receipts: s.docs.map((d) => ({ ...(d.data() as BillReceipt), id: d.id, token: d.get('token') ?? undefined, units: d.get('units') ?? undefined })) })
    }, fail('receipts')))
  })
}

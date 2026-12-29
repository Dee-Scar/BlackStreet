import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { getAuth } from 'firebase-admin/auth'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { db, EMPTY_WALLET, getProfile, note, putNote, str, uidOf, userRef, walletRef, DOJAH_APP_ID, DOJAH_SECRET_KEY, type Profile } from './core'
import { lookup, namesMatch, selfieMatch } from './dojah'

const HANDLE = /^[a-z0-9._]{3,20}$/
const RESERVED = new Set(['admin', 'support', 'blackstreet', 'help', 'security', 'moderator', 'official', 'root'])
const bare = (h: string) => h.trim().toLowerCase().replace(/^@/, '')

function publicCard(p: Partial<Profile> & { avatar?: string; bio?: string; country?: string }) {
  return { name: p.name, first: p.first, handle: p.handle, tier: p.tier, avatar: p.avatar ?? null, bio: p.bio ?? null, country: p.country ?? null, kyc: p.kyc }
}

/** Called once right after Firebase sign-up: creates the account, public profile, handle and an empty wallet. */
export const createProfile = onCall(async (req) => {
  const uid = uidOf(req)
  const name = str(req.data?.name, 'Full name', 80)
  const phone = typeof req.data?.phone === 'string' ? req.data.phone.slice(0, 24) : ''
  const email = req.auth?.token.email ?? ''
  const first = name.split(/\s+/)[0] ?? name
  const seed = bare(req.data?.handle ?? first).replace(/[^a-z0-9._]/g, '').slice(0, 16) || 'trader'

  return db.runTransaction(async (t) => {
    const existing = await t.get(userRef(uid))
    if (existing.exists) return { handle: existing.get('handle') as string, created: false }
    let handle = seed.length >= 3 ? seed : `${seed}${'000'.slice(seed.length)}`
    for (let i = 0; i < 8; i++) {
      const taken = RESERVED.has(handle) || (await t.get(db.doc(`handles/${handle}`))).exists
      if (!taken) break
      handle = `${seed.slice(0, 14)}${Math.floor(Math.random() * 9000 + 1000)}`
    }
    const profile: Profile & Record<string, unknown> = {
      name, first, handle: '@' + handle, email, phone, tier: 1, kyc: 'none', pinSet: false, twoFA: false,
      focus: [], extras: [], prefs: {}, joined: [], following: [], onboarded: false, createdAt: Date.now(),
    }
    t.set(userRef(uid), profile)
    t.set(db.doc(`profiles/${uid}`), publicCard(profile))
    t.set(db.doc(`handles/${handle}`), { uid })
    t.set(walletRef(uid), EMPTY_WALLET)
    putNote(t, uid, { kind: 'success', title: `Welcome to BlackStreet, ${first}`, body: 'Verify your identity to unlock deposits, withdrawals and higher limits.', to: '/verification' })
    return { handle: '@' + handle, created: true }
  })
})

/** Name, @handle, bio, country, photo URL, language and time zone. */
export const updateProfile = onCall(async (req) => {
  const uid = uidOf(req)
  const d = (req.data ?? {}) as Record<string, unknown>
  const patch: Record<string, unknown> = {}
  if (d.name !== undefined) {
    const name = str(d.name, 'Display name', 80)
    if (name.length < 2) throw new HttpsError('invalid-argument', 'Display name is too short.')
    patch.name = name
    patch.first = name.split(/\s+/)[0]
  }
  if (d.bio !== undefined) patch.bio = String(d.bio).slice(0, 200)
  if (d.country !== undefined) patch.country = String(d.country).slice(0, 60)
  if (d.language !== undefined) patch.language = String(d.language).slice(0, 40)
  if (d.tz !== undefined) patch.tz = String(d.tz).slice(0, 60)
  if (d.avatar !== undefined) {
    const a = d.avatar === null ? null : String(d.avatar)
    if (a && !/^https:\/\/(firebasestorage\.googleapis\.com|storage\.googleapis\.com)\/|^http:\/\/(127\.0\.0\.1|localhost):9199\//.test(a)) throw new HttpsError('invalid-argument', 'Upload the photo first.')
    patch.avatar = a
  }

  await db.runTransaction(async (t) => {
    const me = await t.get(userRef(uid))
    if (!me.exists) throw new HttpsError('failed-precondition', 'Finish creating your account first.')
    if (d.handle !== undefined) {
      const h = bare(String(d.handle))
      if (!HANDLE.test(h)) throw new HttpsError('invalid-argument', '3–20 characters: lowercase letters, numbers, dots or underscores.')
      const old = bare(me.get('handle') ?? '')
      if (h !== old) {
        const owner = await t.get(db.doc(`handles/${h}`))
        if (RESERVED.has(h) || (owner.exists && owner.get('uid') !== uid)) throw new HttpsError('already-exists', `@${h} is already taken.`)
        t.set(db.doc(`handles/${h}`), { uid })
        if (old) t.delete(db.doc(`handles/${old}`))
        patch.handle = '@' + h
      }
    }
    t.update(userRef(uid), patch)
    t.set(db.doc(`profiles/${uid}`), publicCard({ ...me.data(), ...patch } as Profile), { merge: true })
  })
  if (patch.name) await getAuth().updateUser(uid, { displayName: patch.name as string }).catch(() => undefined)
  return { ok: true }
})

/* ───────────── Transaction PIN ───────────── */

const hashPin = (pin: string, salt: string) => scryptSync(pin, salt, 32).toString('hex')

export const setPin = onCall(async (req) => {
  const uid = uidOf(req)
  const pin = String(req.data?.pin ?? '')
  if (!/^\d{4,6}$/.test(pin)) throw new HttpsError('invalid-argument', 'PIN must be 4 to 6 digits.')
  if (/^(\d)\1+$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin)) throw new HttpsError('invalid-argument', 'Choose a PIN that is harder to guess.')
  const priv = await db.doc(`private/${uid}`).get()
  if (priv.get('pinHash')) await checkPin(uid, String(req.data?.current ?? ''), false)
  const salt = randomBytes(16).toString('hex')
  await db.doc(`private/${uid}`).set({ pinHash: hashPin(pin, salt), pinSalt: salt, pinTries: 0, pinLockedUntil: 0 }, { merge: true })
  await userRef(uid).update({ pinSet: true })
  await note(uid, { kind: 'security', title: 'Transaction PIN set', body: 'You will be asked for it on withdrawals, transfers and bill payments.', to: '/settings/security' })
  return { ok: true }
})

/** Throws unless the PIN is right. 5 wrong tries locks PIN use for 30 minutes. Money-out calls require a PIN to exist. */
export async function checkPin(uid: string, pin: unknown, required = true) {
  const ref = db.doc(`private/${uid}`)
  const s = await ref.get()
  const hash = s.get('pinHash') as string | undefined
  if (!hash) {
    if (required) throw new HttpsError('failed-precondition', 'Set a transaction PIN first.')
    return
  }
  if ((s.get('pinLockedUntil') ?? 0) > Date.now()) throw new HttpsError('permission-denied', 'Too many wrong PIN attempts. Try again in 30 minutes.')
  const given = Buffer.from(hashPin(String(pin ?? ''), s.get('pinSalt')), 'hex')
  if (given.length === 32 && timingSafeEqual(given, Buffer.from(hash, 'hex'))) {
    if (s.get('pinTries')) await ref.update({ pinTries: 0 })
    return
  }
  const tries = (s.get('pinTries') ?? 0) + 1
  await ref.update(tries >= 5 ? { pinTries: 0, pinLockedUntil: Date.now() + 30 * 60_000 } : { pinTries: tries })
  throw new HttpsError('permission-denied', tries >= 5 ? 'Too many wrong PIN attempts. Try again in 30 minutes.' : `Wrong PIN. ${5 - tries} attempt${5 - tries === 1 ? '' : 's'} left.`)
}

/* ───────────── Identity verification (KYC) ───────────── */

export const submitKyc = onCall({ secrets: [DOJAH_APP_ID, DOJAH_SECRET_KEY], memory: '512MiB', timeoutSeconds: 120 }, async (req) => {
  const uid = uidOf(req)
  const d = (req.data ?? {}) as Record<string, string>
  const firstName = str(d.first, 'First name', 60), lastName = str(d.last, 'Last name', 60)
  const idType = d.idType as 'nin' | 'bvn' | 'passport' | 'dl'
  if (!['nin', 'bvn', 'passport', 'dl'].includes(idType)) throw new HttpsError('invalid-argument', 'Choose an ID type.')
  const idNumber = String(d.idNumber ?? '').replace(/\s/g, '')
  const me = await getProfile(uid)
  if (me.kyc === 'approved') return { status: 'approved', tier: me.tier }

  const record = { idType, idLast4: idNumber.slice(-4), dob: d.dob ?? null, country: d.country ?? null, address: (d.address ?? '').slice(0, 200), docPath: d.docPath ?? null, submittedAt: Date.now() }

  // Passports and driver's licences go to a human reviewer (document photo is in Storage).
  if (idType === 'passport' || idType === 'dl') {
    await db.doc(`private/${uid}`).set({ kyc: { ...record, result: 'manual_review' } }, { merge: true })
    await userRef(uid).update({ kyc: 'review' })
    await note(uid, { kind: 'info', title: 'Verification submitted', body: 'A reviewer will check your document — usually within a few hours.', to: '/verification/review' })
    return { status: 'review' }
  }

  if (!/^\d{11}$/.test(idNumber)) throw new HttpsError('invalid-argument', `Enter your 11-digit ${idType.toUpperCase()}.`)
  const found = await lookup(idType, idNumber, { firstName, lastName })
  const nameOk = namesMatch({ firstName, lastName }, found)
  let face = { match: true, confidence: 0 }
  if (nameOk && d.selfie) face = await selfieMatch(idType, idNumber, d.selfie)
  // Without a selfie a name match alone is not enough: send it to a reviewer.
  if (nameOk && !d.selfie) {
    await db.doc(`private/${uid}`).set({ kyc: { ...record, result: 'manual_review', checkedAt: Date.now() } }, { merge: true })
    await userRef(uid).update({ kyc: 'review' })
    await note(uid, { kind: 'info', title: 'Verification submitted', body: 'Your ID matched. A reviewer will confirm your selfie shortly.', to: '/verification/review' })
    return { status: 'review' }
  }
  const approved = nameOk && face.match && face.confidence >= 70

  await db.doc(`private/${uid}`).set({ kyc: { ...record, result: approved ? 'approved' : nameOk ? 'face_mismatch' : 'name_mismatch', confidence: face.confidence, checkedAt: Date.now() } }, { merge: true })
  if (approved) {
    await userRef(uid).update({ kyc: 'approved', tier: 2, legalName: `${found.firstName} ${found.lastName}`.trim() })
    await db.doc(`profiles/${uid}`).set({ tier: 2, kyc: 'approved' }, { merge: true })
    await note(uid, { kind: 'success', title: 'Verification approved', body: 'Tier 2 unlocked — ₦5,000,000 per transaction.', to: '/verification/approved' })
    return { status: 'approved', tier: 2 }
  }
  await userRef(uid).update({ kyc: 'none' })
  const why = nameOk ? 'Your selfie did not match the photo on your ID record.' : `The name on your ${idType.toUpperCase()} doesn't match "${firstName} ${lastName}".`
  await note(uid, { kind: 'warn', title: 'Verification unsuccessful', body: why, to: '/verification' })
  return { status: 'rejected', reason: why }
})

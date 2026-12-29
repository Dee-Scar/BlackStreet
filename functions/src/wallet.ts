import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https'
import { logger } from 'firebase-functions/v2'
import {
  amountOf, applyDelta, db, getProfile, naira, makeRef, patchTxn, putNote, putTxn, readWallet, requireVerified, str, TIER_MAX, uidOf, userRef,
  PAYSTACK_SECRET_KEY,
} from './core'
import * as paystack from './paystack'
import { checkPin } from './account'

const secrets = [PAYSTACK_SECRET_KEY]

function limitFor(tier: number, amount: number) {
  const max = TIER_MAX[tier] ?? TIER_MAX[1]!
  if (amount > max) throw new HttpsError('failed-precondition', `Your Tier ${tier} limit is ${naira(max)} per transaction. Verify your identity to raise it.`)
}

/* ───────────── Deposits (Paystack checkout) ───────────── */

export const depositInit = onCall({ secrets }, async (req) => {
  const uid = uidOf(req)
  requireVerified(req)
  const amount = amountOf(req.data?.amount, 100)
  const callbackUrl = String(req.data?.callbackUrl ?? '')
  if (!/^https?:\/\/[^\s]+$/.test(callbackUrl)) throw new HttpsError('invalid-argument', 'Missing return URL.')
  const me = await getProfile(uid)
  limitFor(me.tier, amount)

  const reference = makeRef('DEP')
  await db.runTransaction(async (t) => {
    t.set(db.doc(`deposits/${reference}`), { uid, amount, status: 'pending', provider: 'paystack', createdAt: Date.now() })
    putTxn(t, uid, { id: reference, kind: 'deposit', title: 'Deposit · Paystack', sub: 'Card, bank or transfer', amount, meta: 'Awaiting payment', status: 'processing' })
  })
  const r = await paystack.initialize({ email: me.email, amountKobo: Math.round(amount * 100), reference, callbackUrl, uid })
  return { url: r.authorization_url, reference }
})

/** Credits a deposit exactly once, whether triggered by the return page or the webhook. */
async function creditDeposit(reference: string, paidKobo: number, channel: string) {
  return db.runTransaction(async (t) => {
    const ref = db.doc(`deposits/${reference}`)
    const dep = await t.get(ref)
    if (!dep.exists) throw new HttpsError('not-found', 'Unknown deposit reference.')
    const { uid, amount, status } = dep.data() as { uid: string; amount: number; status: string }
    if (status === 'success') return { status: 'success', amount, uid }
    if (Math.round(amount * 100) !== paidKobo) {
      logger.error('Deposit amount mismatch', { reference, amount, paidKobo })
      t.update(ref, { status: 'mismatch', paidKobo })
      return { status: 'mismatch', amount, uid }
    }
    const w = await readWallet(t, uid)
    applyDelta(t, uid, w, { available: amount })
    t.update(ref, { status: 'success', channel, paidAt: Date.now() })
    patchTxn(t, uid, reference, { status: 'completed', meta: channel === 'sandbox' ? 'Paystack sandbox' : `Paystack · ${channel}`, title: `Deposit · ${channel === 'bank_transfer' ? 'bank transfer' : channel === 'sandbox' ? 'Paystack' : channel}` })
    putNote(t, uid, { kind: 'success', title: 'Deposit received', body: `${naira(amount)} credited to your available balance.`, to: `/wallet/history/${reference}` })
    return { status: 'success', amount, uid }
  })
}

export const depositVerify = onCall({ secrets }, async (req) => {
  const uid = uidOf(req)
  const reference = str(req.data?.reference, 'Reference', 60)
  const dep = await db.doc(`deposits/${reference}`).get()
  if (!dep.exists || dep.get('uid') !== uid) throw new HttpsError('not-found', 'Unknown deposit reference.')
  if (dep.get('status') === 'success') return { status: 'success', amount: dep.get('amount') }
  const v = await paystack.verify(reference, Math.round(dep.get('amount') * 100))
  if (v.status === 'success') {
    const r = await creditDeposit(reference, v.amount, v.channel)
    return { status: r.status, amount: r.amount }
  }
  if (v.status === 'failed' || v.status === 'abandoned' || v.status === 'reversed') {
    await db.runTransaction(async (t) => {
      t.update(db.doc(`deposits/${reference}`), { status: v.status })
      patchTxn(t, uid, reference, { status: 'failed', meta: `Paystack · ${v.status}`, amount: 0 })
    })
  }
  return { status: v.status, amount: dep.get('amount') }
})

/** Paystack → POST /paystackWebhook. Set this URL in the Paystack dashboard (Settings → API Keys & Webhooks). */
export const paystackWebhook = onRequest({ secrets }, async (req, res) => {
  if (req.method !== 'POST') { res.status(405).end(); return }
  if (!paystack.validSignature(req.rawBody, req.get('x-paystack-signature'))) { res.status(401).send('bad signature'); return }
  const ev = req.body as { event: string; data: { reference: string; amount: number; channel?: string; status?: string } }
  try {
    if (ev.event === 'charge.success') await creditDeposit(ev.data.reference, ev.data.amount, ev.data.channel ?? 'card')
    else if (ev.event === 'transfer.success') await settleWithdrawal(ev.data.reference, true)
    else if (ev.event === 'transfer.failed' || ev.event === 'transfer.reversed') await settleWithdrawal(ev.data.reference, false, ev.event === 'transfer.reversed' ? 'reversed by the bank' : 'failed')
  } catch (e) {
    logger.error('webhook handling failed', { event: ev.event, ref: ev.data?.reference, e: String(e) })
  }
  res.status(200).send('ok')
})

/* ───────────── Banks ───────────── */

export const listBanks = onCall({ secrets }, async (req) => {
  uidOf(req)
  return { banks: await paystack.banks() }
})

export const resolveBank = onCall({ secrets }, async (req) => {
  const uid = uidOf(req)
  const accountNumber = String(req.data?.accountNumber ?? '')
  const bankCode = String(req.data?.bankCode ?? '')
  if (!/^\d{10}$/.test(accountNumber)) throw new HttpsError('invalid-argument', 'Account number must be 10 digits.')
  if (!bankCode) throw new HttpsError('invalid-argument', 'Choose a bank.')
  const me = await getProfile(uid)
  const r = await paystack.resolveAccount(accountNumber, bankCode, me.name)
  return { accountName: r.account_name }
})

export const addBank = onCall({ secrets }, async (req) => {
  const uid = uidOf(req)
  const accountNumber = String(req.data?.accountNumber ?? '')
  const bankCode = String(req.data?.bankCode ?? '')
  const bankName = str(req.data?.bankName, 'Bank', 80)
  if (!/^\d{10}$/.test(accountNumber)) throw new HttpsError('invalid-argument', 'Account number must be 10 digits.')
  const me = await getProfile(uid)
  const resolved = await paystack.resolveAccount(accountNumber, bankCode, me.name)
  const rec = await paystack.createRecipient({ name: resolved.account_name, accountNumber, bankCode })
  const col = db.collection(`users/${uid}/banks`)
  const existing = await col.get()
  if (existing.size >= 5) throw new HttpsError('resource-exhausted', 'You can save up to 5 bank accounts.')
  const dup = existing.docs.find((d) => d.get('bankCode') === bankCode && d.get('last4') === accountNumber.slice(-4))
  const doc = dup?.ref ?? col.doc()
  await doc.set({ bank: bankName, bankCode, last4: accountNumber.slice(-4), accountName: resolved.account_name, recipientCode: rec.recipient_code, isDefault: existing.empty, at: Date.now() })
  return { id: doc.id, accountName: resolved.account_name }
})

/* ───────────── Withdrawals (Paystack transfers) ───────────── */

export const withdraw = onCall({ secrets }, async (req) => {
  const uid = uidOf(req)
  requireVerified(req)
  const amount = amountOf(req.data?.amount, 100)
  const bankId = str(req.data?.bankId, 'Bank account', 60)
  await checkPin(uid, req.data?.pin)
  const me = await getProfile(uid)
  if (me.kyc !== 'approved') throw new HttpsError('failed-precondition', 'Verify your identity before withdrawing.')
  limitFor(me.tier, amount)
  const bank = await db.doc(`users/${uid}/banks/${bankId}`).get()
  if (!bank.exists) throw new HttpsError('not-found', 'Add a bank account first.')
  const fee = paystack.transferFee(amount)
  const reference = makeRef('WDR')
  const label = `${bank.get('bank')} ••••${bank.get('last4')}`

  await db.runTransaction(async (t) => {
    const w = await readWallet(t, uid)
    applyDelta(t, uid, w, { available: -(amount + fee), pending: amount })
    t.set(db.doc(`withdrawals/${reference}`), { uid, amount, fee, bankId, label, status: 'processing', createdAt: Date.now() })
    putTxn(t, uid, { id: reference, kind: 'withdrawal', title: 'Withdrawal to bank', sub: label, amount: -(amount + fee), meta: `Fee ${naira(fee)}`, status: 'processing' })
  })

  try {
    const r = await paystack.transfer({ amountKobo: Math.round(amount * 100), recipient: bank.get('recipientCode'), reference, reason: 'BlackStreet withdrawal' })
    if (r.status === 'success') await settleWithdrawal(reference, true)
    else if (r.status === 'failed') await settleWithdrawal(reference, false, 'failed')
    // 'pending' / 'processing' settle later via webhook.
  } catch (e) {
    await settleWithdrawal(reference, false, (e as Error).message)
    throw e
  }
  return { reference, fee }
})

async function settleWithdrawal(reference: string, ok: boolean, reason = '') {
  await db.runTransaction(async (t) => {
    const ref = db.doc(`withdrawals/${reference}`)
    const wd = await t.get(ref)
    if (!wd.exists || wd.get('status') !== 'processing') return
    const { uid, amount, fee, label } = wd.data() as { uid: string; amount: number; fee: number; label: string }
    const w = await readWallet(t, uid)
    if (ok) {
      applyDelta(t, uid, w, { pending: -amount })
      t.update(ref, { status: 'success', settledAt: Date.now() })
      patchTxn(t, uid, reference, { status: 'completed' })
      putNote(t, uid, { kind: 'success', title: 'Withdrawal sent', body: `${naira(amount)} is on its way to ${label}.`, to: `/wallet/history/${reference}` })
    } else {
      applyDelta(t, uid, w, { pending: -amount, available: amount + fee })
      t.update(ref, { status: 'failed', reason, settledAt: Date.now() })
      patchTxn(t, uid, reference, { status: 'failed', meta: 'Refunded to wallet' })
      putNote(t, uid, { kind: 'warn', title: 'Withdrawal failed', body: `${naira(amount + fee)} was returned to your wallet${reason ? ` (${reason})` : ''}.`, to: `/wallet/history/${reference}` })
    }
  })
}

/* ───────────── Internal transfer (wallet → wallet by @handle) ───────────── */

export const transfer = onCall(async (req) => {
  const uid = uidOf(req)
  requireVerified(req)
  const amount = amountOf(req.data?.amount, 50)
  const handle = String(req.data?.handle ?? '').trim().toLowerCase().replace(/^@/, '')
  const memo = String(req.data?.note ?? '').slice(0, 80)
  await checkPin(uid, req.data?.pin)
  const h = await db.doc(`handles/${handle}`).get()
  if (!h.exists) throw new HttpsError('not-found', `No BlackStreet user is @${handle}.`)
  const to = h.get('uid') as string
  if (to === uid) throw new HttpsError('invalid-argument', 'You cannot send money to yourself.')
  const reference = makeRef('TRF')

  await db.runTransaction(async (t) => {
    const [meSnap, themSnap] = await Promise.all([t.get(userRef(uid)), t.get(userRef(to))])
    const me = meSnap.data()!, them = themSnap.data()!
    limitFor(me.tier, amount)
    const [wa, wb] = await Promise.all([readWallet(t, uid), readWallet(t, to)])
    applyDelta(t, uid, wa, { available: -amount })
    applyDelta(t, to, wb, { available: amount })
    putTxn(t, uid, { id: reference, kind: 'transfer', title: 'Internal transfer', sub: `To ${them.name} (${them.handle})`, amount: -amount, meta: memo || 'Instant · free', status: 'completed' })
    putTxn(t, to, { id: reference, kind: 'transfer', title: 'Money received', sub: `From ${me.name} (${me.handle})`, amount, meta: memo || 'Instant · free', status: 'completed' })
    putNote(t, to, { kind: 'success', title: `${me.first} sent you ${naira(amount)}`, body: memo || 'It is already in your available balance.', to: `/wallet/history/${reference}` })
  })
  return { reference }
})

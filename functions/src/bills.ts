import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import {
  amountOf, applyDelta, db, getProfile, makeRef, naira, patchTxn, putNote, putTxn, readWallet, requireVerified, str, TIER_MAX, uidOf,
  VTPASS_API_KEY, VTPASS_PUBLIC_KEY, VTPASS_SECRET_KEY,
} from './core'
import * as vt from './vtpass'
import { checkPin } from './account'

const secrets = [VTPASS_API_KEY, VTPASS_SECRET_KEY, VTPASS_PUBLIC_KEY]
const CAT_LABEL: Record<vt.BillCat, string> = { airtime: 'Airtime', data: 'Data', electricity: 'Electricity', cable: 'Cable TV', internet: 'Internet', betting: 'Betting', education: 'Education', water: 'Water' }

/** Same convenience fee the app shows: free for airtime/data, 0.29% capped at ₦150 otherwise. */
const feeFor = (cat: vt.BillCat, amount: number) => (cat === 'airtime' || cat === 'data' ? 0 : Math.min(150, Math.round(amount * 0.0029 * 100) / 100))
const meterType = (plan?: string) => (plan && /postpaid/i.test(plan) ? 'postpaid' : 'prepaid')

/** Plans for data / cable from the biller (live prices). */
export const billPlans = onCall({ secrets }, async (req) => {
  uidOf(req)
  const serviceID = vt.serviceFor(req.data?.cat, str(req.data?.provider, 'Provider'))
  const list = await vt.variations(serviceID)
  return { plans: list.map((v) => ({ code: v.variation_code, name: v.name, amount: Number(v.variation_amount) })) }
})

/** Meter / smartcard / customer-ID name lookup. */
export const billVerify = onCall({ secrets }, async (req) => {
  uidOf(req)
  const cat = req.data?.cat as vt.BillCat
  const account = str(req.data?.account, 'Account', 40).replace(/\s/g, '')
  const serviceID = vt.serviceFor(cat, str(req.data?.provider, 'Provider'))
  const name = await vt.verifyCustomer(serviceID, account, cat === 'electricity' ? meterType(req.data?.plan) : undefined)
  return { name }
})

export const payBill = onCall({ secrets, timeoutSeconds: 120 }, async (req) => {
  const uid = uidOf(req)
  requireVerified(req)
  const d = (req.data ?? {}) as { cat: vt.BillCat; provider: string; plan?: string; account: string; amount: number; phone?: string; pin?: string }
  const cat = d.cat
  if (!CAT_LABEL[cat]) throw new HttpsError('invalid-argument', 'Unknown bill category.')
  const provider = str(d.provider, 'Provider', 60)
  const account = str(d.account, 'Account', 40).replace(/\s/g, '')
  const serviceID = vt.serviceFor(cat, provider)
  await checkPin(uid, d.pin)
  const me = await getProfile(uid)

  // Resolve the real price for fixed-price plans; never trust a client-side amount for those.
  let amount = amountOf(d.amount, cat === 'airtime' ? 50 : 100)
  let variation_code: string | undefined
  let planName = d.plan
  if (cat === 'data' || cat === 'cable' || (cat === 'education' && serviceID === 'waec')) {
    const v = await vt.matchVariation(serviceID, d.plan ?? '', amount)
    variation_code = v.variation_code
    planName = cat === 'cable' ? d.plan : v.name
    if (v.fixedPrice === 'Yes' || cat !== 'cable') amount = Number(v.variation_amount)
  } else if (cat === 'electricity') variation_code = meterType(d.plan)
  if (amount > (TIER_MAX[me.tier] ?? TIER_MAX[1]!)) throw new HttpsError('failed-precondition', `Your Tier ${me.tier} limit is ${naira(TIER_MAX[me.tier]!)} per payment.`)

  const fee = feeFor(cat, amount)
  const total = amount + fee
  const id = makeRef('BILL')
  const title = cat === 'electricity' ? `${provider} · ${planName ?? 'Prepaid'}` : cat === 'cable' ? `${planName ?? provider}` : `${CAT_LABEL[cat]} · ${provider}`
  const receipt = { id, cat, provider, plan: planName ?? null, account, amount, fee, at: Date.now(), status: 'processing' as string, token: null as string | null, units: null as string | null }

  await db.runTransaction(async (t) => {
    const w = await readWallet(t, uid)
    applyDelta(t, uid, w, { available: -total })
    t.set(db.doc(`bills/${id}`), { uid, serviceID, variation_code: variation_code ?? null, account, amount, fee, total, status: 'processing', createdAt: Date.now() })
    t.set(db.doc(`users/${uid}/receipts/${id}`), receipt)
    putTxn(t, uid, { id, kind: 'bill', title, sub: `${provider}${planName ? ' · ' + planName : ''}`, amount: -total, meta: account, status: 'processing' })
  })

  const request_id = vt.requestId(id)
  await db.doc(`bills/${id}`).update({ request_id })
  let r: vt.PayResult
  try {
    r = await vt.pay({
      request_id, serviceID, billersCode: account, variation_code, amount, phone: (d.phone || me.phone || '08000000000').replace(/\D/g, '').replace(/^234/, '0'),
      ...(cat === 'cable' ? { subscription_type: 'change' } : {}), ...(cat === 'education' ? { quantity: 1 } : {}),
    })
  } catch (e) {
    // Network failure after debit: leave it processing; the requery job settles it.
    return { id, status: 'processing', amount, fee, message: (e as Error).message }
  }
  await settleBill(id, r)
  return { id, status: r.status === 'delivered' ? 'completed' : r.status === 'pending' ? 'processing' : 'failed', token: r.token ?? null, units: r.units ?? null, amount, fee, message: r.message }
})

async function settleBill(id: string, r: vt.PayResult) {
  if (r.status === 'pending') return
  await db.runTransaction(async (t) => {
    const ref = db.doc(`bills/${id}`)
    const b = await t.get(ref)
    if (!b.exists || b.get('status') !== 'processing') return
    const { uid, total, amount } = b.data() as { uid: string; total: number; amount: number }
    const w = await readWallet(t, uid)
    const rcpt = db.doc(`users/${uid}/receipts/${id}`)
    if (r.status === 'delivered') {
      t.update(ref, { status: 'completed', token: r.token ?? null, providerRef: r.providerRef ?? null, settledAt: Date.now() })
      t.set(rcpt, { status: 'completed', token: r.token ?? null, units: r.units ?? null }, { merge: true })
      patchTxn(t, uid, id, { status: 'completed' })
      putNote(t, uid, { kind: 'success', title: 'Bill paid', body: `${naira(amount)} payment delivered${r.token ? ' — your token is ready' : ''}.`, to: `/bills/receipt/${id}` })
    } else {
      applyDelta(t, uid, w, { available: total })
      t.update(ref, { status: 'failed', reason: r.message ?? null, settledAt: Date.now() })
      t.set(rcpt, { status: 'failed' }, { merge: true })
      patchTxn(t, uid, id, { status: 'failed', meta: 'Refunded to wallet' })
      putNote(t, uid, { kind: 'warn', title: 'Bill payment failed', body: `${naira(total)} was returned to your wallet. ${r.message ?? ''}`.trim(), to: `/bills/receipt/${id}` })
    }
  })
}

/** Every 10 minutes: re-check payments VTpass reported as pending (or that timed out). */
export const billRequery = onSchedule({ schedule: 'every 10 minutes', secrets }, async () => {
  const stale = await db.collection('bills').where('status', '==', 'processing').where('createdAt', '<', Date.now() - 2 * 60_000).limit(50).get()
  for (const b of stale.docs) {
    const rid = b.get('request_id') as string | undefined
    if (!rid) { await settleBill(b.id, { status: 'failed', message: 'Payment was not sent to the biller.' }); continue }
    const r = await vt.requery(rid).catch(() => null)
    if (r) await settleBill(b.id, r)
  }
})

import { HttpsError } from 'firebase-functions/v2/https'
import { call, DOJAH_APP_ID, DOJAH_ENV, DOJAH_SECRET_KEY, EMULATED, key } from './core'

/*
 * Dojah identity checks (https://docs.dojah.io). BVN / NIN lookup and selfie
 * match against the BVN photo. Sandbox test numbers: BVN 22222222222, NIN 70123456789.
 */

const base = () => (DOJAH_ENV.value() === 'live' ? 'https://api.dojah.io' : 'https://sandbox.dojah.io')
const creds = () => ({ app: key(DOJAH_APP_ID, 'Dojah app ID'), secret: key(DOJAH_SECRET_KEY, 'Dojah secret key') })
export const dojahMock = () => EMULATED && !creds().app

export type Identity = { firstName: string; lastName: string; middleName?: string; dob?: string; phone?: string }

type Entity = { first_name?: string; last_name?: string; middle_name?: string; firstname?: string; surname?: string; middlename?: string; date_of_birth?: string; birthdate?: string; phone_number1?: string; telephoneno?: string }

async function dj<T>(path: string, init: RequestInit = {}) {
  const c = creds()
  const r = await call<{ entity?: T; error?: string }>(base() + path, { ...init, headers: { AppId: c.app, Authorization: c.secret, 'Content-Type': 'application/json' } })
  if (!r.ok || !r.body?.entity) {
    if (r.status === 400 || r.status === 404) throw new HttpsError('not-found', r.body?.error || 'We could not find that ID number.')
    throw new HttpsError('unavailable', r.body?.error || `Identity service error ${r.status}`)
  }
  return r.body.entity
}

export async function lookup(kind: 'bvn' | 'nin', id: string, claimed: Identity): Promise<Identity> {
  if (dojahMock()) return claimed
  const e = await dj<Entity>(kind === 'bvn' ? `/api/v1/kyc/bvn/full?bvn=${id}` : `/api/v1/kyc/nin?nin=${id}`)
  return {
    firstName: e.first_name ?? e.firstname ?? '',
    lastName: e.last_name ?? e.surname ?? '',
    middleName: e.middle_name ?? e.middlename,
    dob: e.date_of_birth ?? e.birthdate,
    phone: e.phone_number1 ?? e.telephoneno,
  }
}

/** Compares a base64 JPEG selfie with the photo on the BVN / NIN record. Returns a 0–100 confidence. */
export async function selfieMatch(kind: 'bvn' | 'nin', id: string, selfieB64: string): Promise<{ match: boolean; confidence: number }> {
  if (dojahMock()) return { match: true, confidence: 92 }
  const e = await dj<{ selfie_verification?: { match: boolean; confidence_value: number } }>(`/api/v1/kyc/${kind}/verify`, {
    method: 'POST', body: JSON.stringify({ [kind]: id, selfie_image: selfieB64.replace(/^data:image\/\w+;base64,/, '') }),
  })
  return { match: !!e.selfie_verification?.match, confidence: Number(e.selfie_verification?.confidence_value ?? 0) }
}

const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')
/** First and last name must both match (in either order, middle names ignored). */
export function namesMatch(a: Identity, b: Identity) {
  const A = [norm(a.firstName), norm(a.lastName)], B = [norm(b.firstName), norm(b.lastName), norm(b.middleName)]
  return A.every((x) => x && B.includes(x))
}

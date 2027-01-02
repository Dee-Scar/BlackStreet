/*
 * Face ID / Touch ID / fingerprint / Windows Hello through WebAuthn (a platform passkey with
 * user verification). The device does the face or fingerprint check; nothing biometric leaves it.
 * There's no server on the free plan, so this is a device lock, not a server sign-in.
 */

export const b64u = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0))
export const rand = (n: number) => crypto.getRandomValues(new Uint8Array(n))

export async function bioAvailable() {
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable() } catch { return false }
}
export function bioName() {
  const ua = navigator.userAgent
  if (/iPhone|iPad/.test(ua)) return 'Face ID'
  if (/Macintosh/.test(ua)) return 'Touch ID'
  if (/Windows/.test(ua)) return 'Windows Hello'
  if (/Android/.test(ua)) return 'fingerprint or face unlock'
  return 'biometrics'
}
export function deviceName() {
  const ua = navigator.userAgent
  return /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows PC' : 'This device'
}

/** Registers a passkey on this device (asks for face / fingerprint) and returns its id. */
export async function registerPasskey(o: { rpName: string; userId: string; userName: string; displayName: string }) {
  const cred = await navigator.credentials.create({
    publicKey: {
      challenge: rand(32),
      rp: { name: o.rpName, id: location.hostname },
      user: { id: new TextEncoder().encode(o.userId), name: o.userName, displayName: o.displayName },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
      attestation: 'none',
    },
  }) as PublicKeyCredential | null
  if (!cred) throw new Error('Set-up was cancelled.')
  return b64u(cred.rawId)
}

/** Asks for face / fingerprint with one of these passkeys. Throws unless the device confirms the user. */
export async function verifyPasskey(ids: string[]) {
  if (!ids.length) throw new Error('Face or fingerprint unlock isn’t set up on this device.')
  const a = await navigator.credentials.get({
    publicKey: {
      challenge: rand(32), rpId: location.hostname, userVerification: 'required', timeout: 60_000,
      allowCredentials: ids.map((id) => ({ type: 'public-key' as const, id: unb64u(id), transports: ['internal' as AuthenticatorTransport] })),
    },
  }) as PublicKeyCredential | null
  if (!a) throw new Error('Cancelled.')
  const flags = new Uint8Array((a.response as AuthenticatorAssertionResponse).authenticatorData)[32] ?? 0
  if (!ids.includes(b64u(a.rawId)) || !(flags & 0x04)) throw new Error('Your device didn’t confirm it was you.')
}

/** True for the browser's "user cancelled / timed out" errors, which shouldn't show an error toast. */
export const isCancel = (e: unknown) => /cancel|NotAllowed|timed out|not allowed|AbortError/i.test(String((e as Error)?.name) + ' ' + String((e as Error)?.message))

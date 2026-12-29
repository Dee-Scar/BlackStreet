/*
 * Live backend switch.
 *  - No VITE_FIREBASE_* config  → demo mode: the original simulated prototype.
 *  - VITE_USE_EMULATORS=1       → local Firebase emulators (no real project needed).
 *  - VITE_FIREBASE_API_KEY etc. → your real Firebase project.
 *  - VITE_FIREBASE_PLAN=spark    → free plan: no Cloud Functions or Storage. Accounts,
 *                                  profiles, posts and messages run on Auth + Firestore;
 *                                  money, uploads, KYC and 2FA show "Coming soon".
 */
const env = import.meta.env
const EMU = env.VITE_USE_EMULATORS === '1'
export const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || (EMU ? 'demo-key' : ''),
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || (EMU ? 'demo-blackstreet.firebaseapp.com' : ''),
  projectId: env.VITE_FIREBASE_PROJECT_ID || (EMU ? 'demo-blackstreet' : ''),
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || (EMU ? 'demo-blackstreet.appspot.com' : ''),
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || (EMU ? 'demo-app' : ''),
}

export const LIVE = !!(config.apiKey && config.projectId)
export const EMULATORS = EMU
/** Cloud Functions + Storage available (Blaze plan or emulators). */
export const SERVER = LIVE && (EMU || env.VITE_FIREBASE_PLAN !== 'spark')
/** Live on the free plan: client-only features. */
export const SPARK = LIVE && !SERVER
/** Must match setGlobalOptions({ region }) in functions/src/index.ts */
export const REGION = env.VITE_FIREBASE_REGION || 'europe-west1'


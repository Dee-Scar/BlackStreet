import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth'
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore'
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions'
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage'

import { config, LIVE, EMULATORS as EMU, REGION } from './env'
export { LIVE, EMULATORS, REGION } from './env'

let app: FirebaseApp | undefined
export let auth: Auth
export let db: Firestore
export let fns: Functions
export let storage: FirebaseStorage

if (LIVE) {
  app = initializeApp(config)
  auth = getAuth(app)
  db = initializeFirestore(app, EMU ? {} : { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
  fns = getFunctions(app, REGION)
  storage = getStorage(app)
  if (EMU) {
    const host = import.meta.env.VITE_EMULATOR_HOST || location.hostname
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true })
    connectFirestoreEmulator(db, host, 8080)
    connectFunctionsEmulator(fns, host, 5001)
    connectStorageEmulator(storage, host, 9199)
  }
}

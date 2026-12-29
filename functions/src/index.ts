import { setGlobalOptions } from 'firebase-functions/v2'

// Closest Google region to West Africa with full Functions support.
setGlobalOptions({ region: 'europe-west1', maxInstances: 20 })

export { createProfile, updateProfile, setPin, submitKyc } from './account'
export { depositInit, depositVerify, paystackWebhook, listBanks, resolveBank, addBank, withdraw, transfer } from './wallet'
export { billPlans, billVerify, payBill, billRequery } from './bills'
export { onMessage } from './social'

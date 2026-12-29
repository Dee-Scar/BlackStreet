import { create } from 'zustand'
import { LIVE } from '@/lib/env'

/** Auth/session status of the live backend (no Firebase import, safe for demo bundles). */
type LiveState = { ready: boolean; uid: string | null; emailVerified: boolean; email: string }
export const useLive = create<LiveState>(() => ({ ready: !LIVE, uid: null, emailVerified: false, email: '' }))

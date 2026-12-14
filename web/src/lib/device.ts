import { useSyncExternalStore } from 'react'

/** Phones get the dedicated mobile screens (BS.pen M25–M40); everything wider gets the desktop app. */
export const MOBILE_QUERY = '(max-width: 767px)'

export const isMobileNow = () => typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(MOBILE_QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, isMobileNow, () => false)
}

import { useEffect } from 'react'
import { create } from 'zustand'

/**
 * Live dollar → naira rate.
 * Primary: CoinGecko's USDT/NGN price (updates every minute, tracks the street dollar rate).
 * Fallback: open.er-api.com USD/NGN (official, updates daily). Both are free, keyless and allow browser requests.
 */
type S = { rate: number | null; prev: number | null; at: number; source: 'live' | 'daily' | null; loading: boolean; error: boolean }
export const useUsdRate = create<S>(() => ({ rate: null, prev: null, at: 0, source: null, loading: false, error: false }))

async function fetchJson(url: string) {
  const r = await fetch(url, { cache: 'no-store' })
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

let inflight: Promise<void> | null = null
export function loadUsdRate() {
  if (inflight) return inflight
  useUsdRate.setState({ loading: true })
  inflight = (async () => {
    let rate: number | null = null, source: S['source'] = null
    try {
      const j = await fetchJson('https://api.coingecko.com/api/v3/simple/price?ids=tether&vs_currencies=ngn')
      if (typeof j?.tether?.ngn === 'number') { rate = j.tether.ngn; source = 'live' }
    } catch { /* fall back below */ }
    if (rate === null) {
      try {
        const j = await fetchJson('https://open.er-api.com/v6/latest/USD')
        if (typeof j?.rates?.NGN === 'number') { rate = j.rates.NGN; source = 'daily' }
      } catch { /* keep the last value */ }
    }
    const s = useUsdRate.getState()
    useUsdRate.setState(rate === null
      ? { loading: false, error: true }
      : { rate, prev: s.rate ?? rate, at: Date.now(), source, loading: false, error: false })
  })().finally(() => { inflight = null })
  return inflight
}

/** Subscribe to the rate; refreshes every 60 s while mounted. */
export function useLiveUsdRate() {
  useEffect(() => {
    if (Date.now() - useUsdRate.getState().at > 30_000) void loadUsdRate()
    const t = setInterval(() => void loadUsdRate(), 60_000)
    return () => clearInterval(t)
  }, [])
  return useUsdRate()
}

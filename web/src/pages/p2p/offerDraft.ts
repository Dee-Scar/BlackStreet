export type OfferDraft = {
  side: 'sell' | 'buy' // sell = you sell crypto (buyers pay you)
  asset: 'USDT' | 'BTC' | 'ETH'
  fiat: 'NGN'
  rateMode: 'fixed' | 'float'
  rate: number
  margin: number
  min: number
  max: number
  available: number
  methods: string[]
  window: number
  terms: string
}

export const MARKET_REF = 1609.2
const KEY = 'bs-offer-draft'
export const defaultDraft: OfferDraft = {
  side: 'sell', asset: 'USDT', fiat: 'NGN', rateMode: 'fixed', rate: 1612.5, margin: 0.21, min: 80000, max: 4000000, available: 3480,
  methods: ['Bank transfer', 'Mobile money'], window: 30,
  terms: 'Transfer must come from a bank account in your own name. Use the order reference as narration. Do not mention crypto or USDT in the narration.',
}
export const loadDraft = (): OfferDraft => {
  try { return { ...defaultDraft, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') } } catch { return defaultDraft }
}
export const saveDraft = (d: Partial<OfferDraft>) => sessionStorage.setItem(KEY, JSON.stringify({ ...loadDraft(), ...d }))
export const clearDraft = () => sessionStorage.removeItem(KEY)
export const effectiveRate = (d: OfferDraft) => (d.rateMode === 'fixed' ? d.rate : Math.round(MARKET_REF * (1 + d.margin / 100) * 100) / 100)

export type Seller = {
  id: string
  name: string
  handle: string
  location: string
  since: string
  orders: number
  completion: number
  release: string
  releaseExact: string
  rating: number
  verified: boolean
  gold?: boolean
  rc?: string
  orders30: number
  cancelled: number
  disputesOpened: number
  disputesLost: number
  bank: { name: string; number: string; account: string }
}

export type Offer = {
  id: string
  sellerId: string
  side: 'sell' | 'buy' // seller sells USDT (you buy) | merchant buys USDT (you sell)
  asset: 'USDT' | 'BTC' | 'ETH'
  rate: number
  min: number
  max: number
  available: number
  methods: string[]
  window: number
}

export const sellers: Seller[] = [
  { id: 'nkem', name: 'Nkem Exchange', handle: '@nkem.e', location: 'Lagos, Nigeria', since: 'Mar 2023', orders: 1204, completion: 99.4, release: '~4 min', releaseExact: '4 min 12 s', rating: 4.96, verified: true, gold: true, rc: 'RC 1882940', orders30: 148, cancelled: 2, disputesOpened: 3, disputesLost: 0, bank: { name: 'Guaranty Trust Bank', number: '0122447190', account: 'Nkem Chukwu Ventures Ltd' } },
  { id: 'adaeze', name: 'Adaeze Digital', handle: '@adaeze.d', location: 'Abuja, Nigeria', since: 'Jul 2023', orders: 892, completion: 99.1, release: '~5 min', releaseExact: '5 min 02 s', rating: 4.91, verified: true, orders30: 96, cancelled: 3, disputesOpened: 2, disputesLost: 0, bank: { name: 'Zenith Bank', number: '2087734410', account: 'Adaeze Digital Services' } },
  { id: 'tari', name: 'Tari Digital', handle: '@tari.dg', location: 'Port Harcourt, Nigeria', since: 'Jan 2022', orders: 2061, completion: 98.7, release: '~7 min', releaseExact: '6 min 48 s', rating: 4.88, verified: true, orders30: 211, cancelled: 6, disputesOpened: 5, disputesLost: 1, bank: { name: 'Access Bank', number: '0691123387', account: 'Tari Digital Ltd' } },
  { id: 'chidi', name: 'Chidi Capital', handle: '@chidi.k', location: 'Enugu, Nigeria', since: 'Oct 2024', orders: 318, completion: 96.8, release: '~11 min', releaseExact: '10 min 40 s', rating: 4.71, verified: false, orders30: 41, cancelled: 4, disputesOpened: 2, disputesLost: 1, bank: { name: 'First Bank', number: '3110298745', account: 'Chidi Kalu' } },
  { id: 'yemi', name: 'Yemi FX', handle: '@yemi.fx', location: 'Ibadan, Nigeria', since: 'May 2021', orders: 5407, completion: 99.8, release: '~3 min', releaseExact: '2 min 55 s', rating: 4.98, verified: true, gold: true, orders30: 402, cancelled: 1, disputesOpened: 4, disputesLost: 0, bank: { name: 'Kuda Bank', number: '2004418823', account: 'Yemi Adeyemi FX' } },
]

export const offers: Offer[] = [
  { id: 'BS-OFR-2210', sellerId: 'nkem', side: 'sell', asset: 'USDT', rate: 1612.5, min: 80000, max: 4000000, available: 3480, methods: ['Bank transfer', 'Mobile money'], window: 30 },
  { id: 'BS-OFR-2214', sellerId: 'adaeze', side: 'sell', asset: 'USDT', rate: 1611.8, min: 100000, max: 2500000, available: 1920, methods: ['Bank transfer', 'Wise'], window: 30 },
  { id: 'BS-OFR-2198', sellerId: 'tari', side: 'sell', asset: 'USDT', rate: 1610.4, min: 50000, max: 6000000, available: 8140, methods: ['Bank transfer', 'Opay'], window: 30 },
  { id: 'BS-OFR-2231', sellerId: 'chidi', side: 'sell', asset: 'USDT', rate: 1608.0, min: 50000, max: 900000, available: 612.4, methods: ['Wise'], window: 30 },
  { id: 'BS-OFR-2177', sellerId: 'yemi', side: 'sell', asset: 'USDT', rate: 1606.25, min: 200000, max: 12000000, available: 24300, methods: ['Bank transfer', 'Mobile money'], window: 30 },
  { id: 'BS-OFR-2211', sellerId: 'nkem', side: 'buy', asset: 'USDT', rate: 1598.0, min: 80000, max: 2000000, available: 1150, methods: ['Bank transfer'], window: 30 },
  { id: 'BS-OFR-2240', sellerId: 'yemi', side: 'buy', asset: 'USDT', rate: 1601.5, min: 100000, max: 8000000, available: 9800, methods: ['Bank transfer', 'Mobile money'], window: 30 },
  { id: 'BS-OFR-2244', sellerId: 'tari', side: 'buy', asset: 'USDT', rate: 1599.2, min: 50000, max: 3000000, available: 4200, methods: ['Bank transfer'], window: 30 },
  { id: 'BS-OFR-2250', sellerId: 'adaeze', side: 'buy', asset: 'USDT', rate: 1597.0, min: 100000, max: 1500000, available: 940, methods: ['Wise', 'Bank transfer'], window: 30 },
]

const party = (id: string, name: string, orders: number, completion: number, since: string, verified = true): Seller => ({ id, name, handle: '@' + name.split(' ')[0]!.toLowerCase(), location: 'Lagos, Nigeria', since, orders, completion, release: '~5 min', releaseExact: '5 min', rating: 4.8, verified, orders30: 12, cancelled: 0, disputesOpened: 0, disputesLost: 0, bank: { name: 'GTBank', number: '0123456789', account: name } })
export const buyers: Seller[] = [
  party('kunle', 'Kunle Udo', 58, 98.3, '2023'),
  party('bisi', 'Bisi Ileri', 112, 99.1, '2022'),
  party('tariade', 'Tari Ade', 21, 90.5, '2025', false),
  party('femi', 'Femi Adebayo', 34, 100, '2024'),
  party('amaka', 'Amaka Obi', 47, 97.9, '2024'),
]
export const sellerById = (id: string) => sellers.find((s) => s.id === id) ?? buyers.find((s) => s.id === id)
export const offerById = (id: string) => offers.find((o) => o.id === id)

export const feedback = [
  { name: 'Adeola O.', when: '2 days ago', text: 'Released within three minutes of my transfer landing. Clear instructions, no back and forth.' },
  { name: 'Kunle U.', when: '5 days ago', text: 'Rate held exactly as quoted. Asked me to re-send the narration which slowed things slightly.' },
  { name: 'Bisi I.', when: '1 week ago', text: 'Fast and professional. Has become my default seller for larger amounts.' },
]

export const tradeTerms = [
  'Transfer must come from a bank account in your own name. Third-party payments will be rejected and disputed.',
  'Use the exact order reference as your transfer narration so payment can be matched quickly.',
  'Pay within the 30-minute window. Unpaid orders are cancelled automatically and the reservation is released.',
  'Mark the order as paid only after your bank confirms the debit. Do not mark as paid in advance.',
]

export const methodColor: Record<string, string> = {
  'Bank transfer': 'bg-gold',
  'Mobile money': 'bg-green',
  Wise: 'bg-blue',
  Opay: 'bg-green',
  PayPal: 'bg-blue',
  Payoneer: 'bg-amber',
}

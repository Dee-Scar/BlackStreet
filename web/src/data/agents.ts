export type Service = {
  id: string
  name: string
  platform: string
  desc: string
  fee: number
  turnaround: string
  min: number
  max: number
  status: 'available' | 'busy' | 'unavailable'
}

export type Agent = {
  id: string
  name: string
  handle: string
  mode: 'funding & payouts' | 'funding only' | 'payouts only'
  country: string
  platforms: string[]
  rating: number
  reviews: number
  funded: number
  response: number // minutes
  fee: number
  success: number
  online: boolean
  since: string
  about: string
  languages: string[]
  services: Service[]
}

const svc = (agent: string, i: number, s: Omit<Service, 'id'>): Service => ({ id: `${agent}-${i}`, ...s })

const defaultServices = (id: string, platforms: string[], fee: number, response: number): Service[] =>
  platforms.map((p, i) =>
    svc(id, i, {
      name: i === 1 ? `${p} withdrawal` : `${p} deposit${p === 'Exness' ? ' (MT4/MT5)' : ''}`,
      platform: p,
      desc: i === 1 ? `Withdraw from your ${p} wallet and receive naira in your bank account.` : `Fund your ${p} account from your naira wallet. Proof of deposit sent every time.`,
      fee: +(fee + i * 0.2).toFixed(1),
      turnaround: `Within ${response + i * 10} min`,
      min: 20000,
      max: 6000000,
      status: i === 2 ? 'busy' : 'available',
    }),
  )

export const agents: Agent[] = [
  {
    id: 'kwame', name: 'Kwame Agyei', handle: '@kwameagent', mode: 'funding & payouts', country: 'Accra, Ghana', platforms: ['Exness', 'Deriv', 'JustMarkets'],
    rating: 4.9, reviews: 218, funded: 1204, response: 8, fee: 1.2, success: 99.2, online: true, since: 'March 2023', languages: ['English', 'Twi', 'French'],
    about: 'I have funded trading accounts for Nigerian and Ghanaian traders since 2019. I specialise in Exness, Deriv and JustMarkets deposits for clients whose cards are declined, and I also stand in as the payout channel when you withdraw. Every deposit is confirmed with a platform screenshot before escrow is released.',
    services: [
      svc('kwame', 0, { name: 'Exness deposit (MT4/MT5)', platform: 'Exness', desc: 'Fund your Exness account from your naira wallet. Proof of deposit sent every time.', fee: 1.2, turnaround: 'Within 10 min', min: 20000, max: 8000000, status: 'available' }),
      svc('kwame', 1, { name: 'Deriv withdrawal', platform: 'Deriv', desc: 'Withdraw from your Deriv wallet and receive naira in your bank account.', fee: 1.5, turnaround: 'Within 30 min', min: 50000, max: 5000000, status: 'available' }),
      svc('kwame', 2, { name: 'JustMarkets deposit', platform: 'JustMarkets', desc: 'Top up a JustMarkets account in USD from your naira balance.', fee: 1.3, turnaround: 'Same business day', min: 20000, max: 6000000, status: 'busy' }),
      svc('kwame', 3, { name: 'Alipay funding (CNY)', platform: 'Alipay', desc: 'Fund an Alipay balance in CNY for supplier payments.', fee: 1.8, turnaround: 'Within 1 hour', min: 100000, max: 4000000, status: 'unavailable' }),
    ],
  },
  { id: 'ngozi', name: 'Ngozi Mbeki', handle: '@ngozipay', mode: 'funding & payouts', country: 'Lagos, Nigeria', platforms: ['Exness', 'Bybit', 'Alipay'], rating: 4.8, reviews: 164, funded: 880, response: 12, fee: 1.0, success: 98.6, online: true, since: 'June 2023', languages: ['English', 'Yoruba'], about: 'Full-time agent for Exness and Bybit funding with same-hour turnaround. I keep every receipt in chat so you always have a paper trail.', services: [] },
  { id: 'thabo', name: 'Thabo Sithole', handle: '@thabofx', mode: 'funding only', country: 'Johannesburg, South Africa', platforms: ['Deriv', 'JustMarkets', 'XM'], rating: 5.0, reviews: 97, funded: 512, response: 6, fee: 1.5, success: 99.8, online: true, since: 'September 2023', languages: ['English', 'Zulu'], about: 'Deriv and XM specialist. Fast, precise and always online during the London and New York sessions.', services: [] },
  { id: 'amina', name: 'Amina Diallo', handle: '@aminapay', mode: 'funding & payouts', country: 'Dakar, Senegal', platforms: ['Exness', 'Alipay', 'OctaFX'], rating: 4.7, reviews: 311, funded: 1660, response: 15, fee: 0.9, success: 98.1, online: false, since: 'January 2022', languages: ['French', 'English', 'Wolof'], about: 'Francophone and anglophone clients welcome. Alipay supplier payments are my speciality.', services: [] },
  { id: 'chinedu', name: 'Chinedu Obi', handle: '@chineduagent', mode: 'funding & payouts', country: 'Abuja, Nigeria', platforms: ['Deriv', 'Exness', 'Bybit'], rating: 4.9, reviews: 142, funded: 744, response: 9, fee: 1.2, success: 99.0, online: true, since: 'April 2024', languages: ['English', 'Igbo'], about: 'Ex-bank operations. I fund Deriv and Exness quickly and share platform proof every time.', services: [] },
  { id: 'grace', name: 'Grace Wanjiru', handle: '@gracekes', mode: 'funding & payouts', country: 'Nairobi, Kenya', platforms: ['Exness', 'JustMarkets', 'Alipay'], rating: 4.8, reviews: 402, funded: 2118, response: 5, fee: 1.1, success: 99.4, online: true, since: 'November 2021', languages: ['English', 'Swahili'], about: 'East Africa’s busiest Exness agent on BlackStreet. M-Pesa and naira both accepted.', services: [] },
  { id: 'yusuf', name: 'Yusuf El-Amin', handle: '@yusufcairo', mode: 'payouts only', country: 'Cairo, Egypt', platforms: ['Alipay', 'Bybit', 'XM'], rating: 4.6, reviews: 88, funded: 396, response: 20, fee: 1.4, success: 97.9, online: false, since: 'February 2024', languages: ['Arabic', 'English'], about: 'Payouts from Bybit and XM to local bank accounts across North Africa.', services: [] },
  { id: 'zanele', name: 'Zanele Ndlovu', handle: '@zanelepay', mode: 'funding & payouts', country: 'Durban, South Africa', platforms: ['Exness', 'Deriv', 'Bybit'], rating: 4.9, reviews: 176, funded: 905, response: 7, fee: 1.3, success: 99.1, online: true, since: 'August 2023', languages: ['English', 'Xhosa'], about: 'Weekend availability, quick Deriv payouts and transparent fees.', services: [] },
  { id: 'ibrahim', name: 'Ibrahim Bello', handle: '@ibrahimfx', mode: 'funding only', country: 'Kano, Nigeria', platforms: ['JustMarkets', 'Exness', 'OctaFX'], rating: 4.5, reviews: 63, funded: 284, response: 25, fee: 0.8, success: 97.2, online: false, since: 'May 2024', languages: ['English', 'Hausa'], about: 'Lowest fees for JustMarkets and OctaFX funding in Northern Nigeria.', services: [] },
]

for (const a of agents) if (!a.services.length) a.services = defaultServices(a.id, a.platforms, a.fee, a.response)

export const agentById = (id: string) => agents.find((a) => a.id === id)
export const platformsAll = ['Exness', 'Deriv', 'JustMarkets', 'Bybit', 'Alipay', 'XM', 'OctaFX'] as const
export const USD_RATE = 1612.5

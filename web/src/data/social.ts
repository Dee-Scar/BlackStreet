export type Community = {
  id: string
  name: string
  category: 'Forex' | 'Crypto' | 'Business' | 'Investing' | 'Importers' | 'Learning'
  members: number
  online: number
  desc: string
  price: number // 0 = free
  private: boolean
  img: string
  owner: string
  rules: string[]
}

export const communities: Community[] = [
  { id: 'lagos-fx', name: 'Lagos FX Traders', category: 'Forex', members: 4281, online: 62, price: 5000, private: true, img: '/img/c5.webp', owner: 'Tunde Bakare', desc: 'Daily rate intelligence, settlement tips and verified counterparties for West African FX.', rules: ['Share rates with a source and timestamp.', 'No unsolicited DMs offering trades — use P2P escrow.', 'Respect the 3-message rule during live calls.'] },
  { id: 'afro-crypto', name: 'Afro Crypto Circle', category: 'Crypto', members: 9140, online: 231, price: 0, private: false, img: '/img/c6.webp', owner: 'Ama Owusu', desc: 'Market structure, on-chain flows and stablecoin settlement across the continent.', rules: ['No shilling or referral links.', 'Cite on-chain data where you can.', 'Be kind to newcomers.'] },
  { id: 'importers-guild', name: 'Importers Guild', category: 'Business', members: 2765, online: 41, price: 12000, private: true, img: '/img/c7.webp', owner: 'Femi Adebayo', desc: 'Sourcing routes, freight costs and customs clearance for African importers.', rules: ['Supplier reviews must be first-hand.', 'Freight quotes include date and route.', 'No price fixing discussions.'] },
  { id: 'naira-builders', name: 'Naira Builders', category: 'Business', members: 1908, online: 18, price: 7500, private: true, img: '/img/c8.webp', owner: 'Chioma Eze', desc: 'Founders building payment products for the Nigerian market.', rules: ['Keep pitches to the Friday thread.', 'Respect confidentiality of shared decks.'] },
  { id: 'accra-remit', name: 'Accra Remittance Desk', category: 'Forex', members: 1142, online: 22, price: 0, private: false, img: '/img/c9.webp', owner: 'Kwame Agyei', desc: 'Ghana-focused remittance corridors and agent coordination.', rules: ['Agent offers only via BlackStreet.', 'Report suspicious activity to moderators.'] },
  { id: 'stablecoin', name: 'Stablecoin Settlement', category: 'Crypto', members: 3440, online: 77, price: 9000, private: true, img: '/img/c10.webp', owner: 'Ngozi Mbeki', desc: 'USDT and USDC rails for cross-border African trade.', rules: ['No custody offers in chat.', 'Share chain + tx hash for settlement proof.'] },
  { id: 'kenya-trade', name: 'Kenya Trade Circle', category: 'Business', members: 2017, online: 29, price: 4500, private: true, img: '/img/c11.webp', owner: 'Grace Wanjiru', desc: 'M-Pesa integrations, import duties and East African logistics.', rules: ['English or Swahili please.', 'No spam.'] },
  { id: 'diaspora', name: 'Diaspora Investors', category: 'Investing', members: 5623, online: 104, price: 15000, private: true, img: '/img/c12.webp', owner: 'Bisi Ige', desc: 'Property, equities and FX plays for the African diaspora.', rules: ['Disclose any position you discuss.', 'Not financial advice — do your own research.'] },
]
export const communityById = (id: string) => communities.find((c) => c.id === id)

export const categories = [
  { name: 'Forex', groups: 412 }, { name: 'Crypto', groups: 288 }, { name: 'Importers', groups: 164 },
  { name: 'Business', groups: 331 }, { name: 'Learning', groups: 97 }, { name: 'Investing', groups: 142 },
] as const

export type Room = {
  id: string
  group: string
  initials: string
  title: string
  kind: 'Audio' | 'Video'
  listeners: number
  speakers: number
  access: 'open' | 'paid' | 'invite'
  price?: number
  color: string
  startedMin: number
  groupMembers: number
}

export const rooms: Room[] = [
  { id: 'lagos-hub', group: 'Lagos Traders Hub', initials: 'LT', title: 'Morning rate call — where the parallel market opens', kind: 'Audio', listeners: 42, speakers: 3, access: 'open', color: '#2a2618', startedMin: 12, groupMembers: 2210 },
  { id: 'naira-exchange', group: 'Naira Exchange Circle', initials: 'NE', title: 'Reading the CBN circular line by line', kind: 'Video', listeners: 128, speakers: 6, access: 'open', color: '#1f3326', startedMin: 38, groupMembers: 5120 },
  { id: 'whales', group: 'BlackStreet Whales', initials: 'BW', title: 'Position sizing for the December window', kind: 'Audio', listeners: 64, speakers: 4, access: 'paid', price: 7500, color: '#33201f', startedMin: 21, groupMembers: 812 },
  { id: 'abuja-agents', group: 'Abuja Agents Only', initials: 'AO', title: 'Agent payout clinic — bring your failed settlements', kind: 'Audio', listeners: 37, speakers: 2, access: 'open', color: '#1f2433', startedMin: 9, groupMembers: 640 },
  { id: 'crypto-ng', group: 'Crypto Nigeria Traders', initials: 'CT', title: 'BTC above 94k — reading the local premium', kind: 'Video', listeners: 216, speakers: 8, access: 'paid', price: 2500, color: '#263022', startedMin: 44, groupMembers: 3412 },
  { id: 'merchants', group: 'Small Merchants Union', initials: 'SM', title: 'How to price when your supplier quotes in dollars', kind: 'Audio', listeners: 19, speakers: 3, access: 'open', color: '#332a1f', startedMin: 15, groupMembers: 980 },
  { id: 'ph-desk', group: 'Port Harcourt FX Desk', initials: 'PH', title: 'Closed-door rate desk — verified agents only', kind: 'Audio', listeners: 12, speakers: 2, access: 'invite', color: '#1f332d', startedMin: 30, groupMembers: 220 },
]
export const roomById = (id: string) => rooms.find((r) => r.id === id)

export const scheduled = [
  { id: 's1', title: 'Naira outlook: Q1 settlement', group: 'Lagos FX Traders', when: 'Today · 18:00 WAT', live: true },
  { id: 's2', title: 'Stablecoin rails explained', group: 'Afro Crypto Circle', when: 'Tomorrow · 20:00 WAT', going: 42 },
  { id: 's3', title: 'Freight costs from Guangzhou', group: 'Importers Guild', when: 'Fri · 16:30 WAT', going: 18 },
]

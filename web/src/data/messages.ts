import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Msg = { id: string; from: 'me' | 'them' | 'system'; text: string; at: string; url?: string }
export type Thread = {
  id: string
  name: string
  avatar?: string
  kind: 'Orders' | 'Agents' | 'Support' | 'Community'
  verified?: boolean
  online?: boolean
  preview: string
  when: string
  unread: number
  tag: string
  tagTone: 'green' | 'amber' | 'blue' | 'neutral'
  order?: { title: string; ref: string; to: string }
  messages: Msg[]
}

export const threads: Thread[] = [
  {
    id: 'tari', name: 'Tari Digital', kind: 'Orders', verified: true, online: true, preview: 'Payment confirmed — releasing now', when: '2m', unread: 2, tag: 'Order BS-P2P-88104', tagTone: 'green',
    order: { title: 'Buy 608.00 USDT · ₦980,000.00', ref: 'BS-P2P-88104 · escrow active', to: '/wallet/history/BS-P2P-88104' },
    messages: [
      { id: '1', from: 'them', text: 'I’ve received the ₦980,000.00. Checking it against the narration now.', at: '14:12' },
      { id: '2', from: 'me', text: 'Thanks. Narration is BS-P2P-88104, sent from GTBank ****4471.', at: '14:13' },
      { id: '3', from: 'them', text: 'Confirmed. Releasing the USDT from escrow now.', at: '14:15' },
      { id: '4', from: 'system', text: 'Tari Digital released 608.00 USDT from escrow · 14:16', at: '14:16' },
      { id: '5', from: 'me', text: 'Received, thank you. Will trade again.', at: '14:17' },
    ],
  },
  {
    id: 'nkem', name: 'Nkem Exchange', kind: 'Orders', verified: true, online: true, preview: 'Can you send the receipt again?', when: '18m', unread: 1, tag: 'Order BS-P2P-88402', tagTone: 'amber',
    order: { title: 'Buy 1,000.00 USDT · ₦1,612,500.00', ref: 'BS-P2P-88402 · awaiting seller', to: '/p2p/orders/BS-P2P-88402' },
    messages: [
      { id: '1', from: 'me', text: 'Payment sent from GTBank ••••4471 with narration BS-P2P-88402.', at: '14:06' },
      { id: '2', from: 'them', text: 'Can you send the receipt again? The first one was blurry.', at: '14:07' },
    ],
  },
  { id: 'support', name: 'BlackStreet Support', kind: 'Support', verified: true, preview: 'Your dispute BS-DSP-0417 was resolved', when: '1h', unread: 0, tag: 'Dispute', tagTone: 'blue', messages: [{ id: '1', from: 'them', text: 'Hi Adeola — your dispute BS-DSP-0417 was resolved in your favour. The reserved USDT has been released to your wallet.', at: '13:02' }] },
  { id: 'chidi', name: 'Chidi FX', kind: 'Agents', online: true, preview: 'Rates are moving, check the live room', when: '3h', unread: 0, tag: 'Agent', tagTone: 'neutral', messages: [{ id: '1', from: 'them', text: 'Rates are moving, check the live room. Naira Exchange Circle is on now.', at: '11:20' }] },
  { id: 'kwame', name: 'Kwame Agyei', kind: 'Agents', verified: true, online: true, preview: 'That works. I’ll upload the deposit screenshot…', when: '5h', unread: 0, tag: 'Agent · BS-AG-3318-0071', tagTone: 'neutral',
    order: { title: 'Exness deposit · ₦1,612,500.00', ref: 'BS-AG-3318-0071 · awaiting agent', to: '/agents/requests/BS-AG-3318-0071' },
    messages: [
      { id: '1', from: 'them', text: 'Got it — funding your MT5 now, give me 5 minutes.', at: '09:43' },
      { id: '2', from: 'me', text: 'No rush. I just need it before the London open.', at: '09:44' },
      { id: '3', from: 'them', text: 'That works. I’ll upload the deposit screenshot as soon as it clears.', at: '09:45' },
    ] },
  { id: 'amaka', name: 'Amaka O.', kind: 'Orders', preview: 'Thanks for the quick release 🙏', when: 'Yesterday', unread: 0, tag: 'Order BS-P2P-87920', tagTone: 'neutral', messages: [{ id: '1', from: 'them', text: 'Thanks for the quick release 🙏', at: '18:21' }] },
  { id: 'lagos-hub', name: 'Lagos Traders Hub', kind: 'Community', preview: 'Ngozi posted a new rate sheet', when: '2d', unread: 0, tag: 'Community', tagTone: 'neutral', messages: [{ id: '1', from: 'them', text: 'Ngozi posted a new rate sheet: USD/NGN 1,612 – 1,618 parallel open.', at: '07:30' }] },
]

const replies = [
  'Got it, give me a moment to check.',
  'Thanks — confirming on my side now.',
  'All good. I’ll update you shortly.',
  'Received. Anything else you need?',
]

type ChatState = {
  extra: Record<string, Msg[]>
  read: Record<string, boolean>
  typing: string | null
  send: (id: string, text: string) => void
  open: (id: string) => void
}

const hhmm = () => new Date().toTimeString().slice(0, 5)

export const useChat = create<ChatState>()(
  persist(
    (set) => ({
      extra: {},
      read: {},
      typing: null,
      open: (id) => set((s) => ({ read: { ...s.read, [id]: true } })),
      send: (id, text) => {
        const m: Msg = { id: Math.random().toString(36).slice(2), from: 'me', text, at: hhmm() }
        set((s) => ({ extra: { ...s.extra, [id]: [...(s.extra[id] ?? []), m] } }))
        setTimeout(() => set({ typing: id }), 700)
        setTimeout(() => {
          const r: Msg = { id: Math.random().toString(36).slice(2), from: 'them', text: replies[Math.floor(Math.random() * replies.length)]!, at: hhmm() }
          set((s) => ({ typing: null, extra: { ...s.extra, [id]: [...(s.extra[id] ?? []), r] } }))
        }, 2200)
      },
    }),
    { name: 'blackstreet-chat', partialize: (s) => ({ extra: s.extra, read: s.read }) },
  ),
)

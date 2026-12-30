import { LIVE } from '@/lib/env'
import { threads, useChat } from '@/data/messages'
import { useLiveUnread } from '@/store/liveChat'

const useDemoUnread = () => {
  const read = useChat((s) => s.read)
  return threads.reduce((a, t) => a + (read[t.id] ? 0 : t.unread), 0)
}

/** Unread messages across all conversations: the live Firestore inbox, or the demo threads. LIVE is fixed at build time. */
export const useMessageUnread: () => number = LIVE ? useLiveUnread : useDemoUnread

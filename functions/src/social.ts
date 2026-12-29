import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { FieldValue } from 'firebase-admin/firestore'
import { db, note } from './core'

/** New chat message → bump the thread preview + unread counter and notify the other member. */
export const onMessage = onDocumentCreated('threads/{tid}/messages/{mid}', async (ev) => {
  const msg = ev.data?.data() as { from: string; text: string } | undefined
  if (!msg) return
  const threadRef = db.doc(`threads/${ev.params.tid}`)
  const thread = await threadRef.get()
  const members = (thread.get('members') ?? []) as string[]
  const to = members.find((m) => m !== msg.from)
  if (!to) return
  await threadRef.update({ lastText: msg.text.slice(0, 140), lastFrom: msg.from, lastAt: Date.now(), [`unread.${to}`]: FieldValue.increment(1) })
  const sender = await db.doc(`profiles/${msg.from}`).get()
  await note(to, { kind: 'message', title: `${sender.get('name') ?? 'Someone'} sent you a message`, body: `“${msg.text.slice(0, 90)}”`, to: `/messages?t=${msg.from}` })
})

import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LIVE } from '@/lib/env'

export type PostKind = 'Update' | 'Signal' | 'Alert' | 'Recap' | 'Poll'
export type MyPost = {
  id: string; community: string; author: string; kind: PostKind; text: string; at: number
  membersOnly: boolean; pinned: boolean; comments: boolean
  image?: string; file?: string; fileUrl?: string; link?: string; poll?: string[]
  /** live mode: who wrote it (mine = authorId is the signed-in user) */
  authorId?: string; authorHandle?: string; authorAvatar?: string; mine?: boolean
}
export type Draft = Omit<MyPost, 'id' | 'community' | 'author' | 'at'>

type S = {
  posts: MyPost[]
  /** live mode: real-time feed per community id */
  feeds: Record<string, MyPost[]>
  drafts: Record<string, Draft>
  publish: (p: Omit<MyPost, 'id' | 'at'>) => Promise<MyPost | null>
  remove: (community: string, id: string) => Promise<void>
  saveDraft: (community: string, d: Draft) => void
  clearDraft: (community: string) => void
}

export const POST_MAX = 1000

/** Files picked in the composer, kept in memory until the post is published (live mode uploads them). */
export const pendingFiles = new Map<string, File>()

async function dataUrlToBlob(u: string) { return (await fetch(u)).blob() }

export const usePosts = create<S>()(persist((set) => ({
  posts: [],
  feeds: {},
  drafts: {},
  publish: async (p) => {
    const dropDraft = () => set((s) => { const drafts = { ...s.drafts }; delete drafts[p.community]; return { drafts } })
    if (!LIVE) {
      const post: MyPost = { ...p, id: `post-${Date.now().toString(36)}`, at: Date.now(), mine: true }
      set((s) => ({ posts: [post, ...s.posts] }))
      dropDraft()
      return post
    }
    const { socialApi, accountApi, errMsg } = await import('@/lib/api')
    const { useApp } = await import('./app')
    const u = useApp.getState().user
    try {
      let image: string | undefined
      if (p.image?.startsWith('data:')) image = (await accountApi.uploadFile(await dataUrlToBlob(p.image), 'post.jpg')).url
      else image = p.image
      let file: { name: string; url: string } | undefined
      const f = p.file ? pendingFiles.get(p.file) : undefined
      if (f) { file = { name: f.name, url: (await accountApi.uploadFile(f, f.name)).url }; pendingFiles.delete(f.name) }
      const ref = await socialApi.publishPost(p.community, {
        text: p.text, kind: p.kind, image, file, link: p.link, poll: p.poll, pinned: p.pinned, membersOnly: p.membersOnly,
      }, { name: u.name, handle: u.handle, avatar: u.avatar })
      dropDraft()
      return { ...p, id: ref.id, at: Date.now(), mine: true }
    } catch (e) {
      const { toast } = await import('sonner')
      toast.error('Could not publish', { description: errMsg(e) })
      return null
    }
  },
  remove: async (community, id) => {
    if (!LIVE) { set((s) => ({ posts: s.posts.filter((x) => x.id !== id) })); return }
    const { socialApi } = await import('@/lib/api')
    await socialApi.deletePost(community, id)
  },
  saveDraft: (community, d) => set((s) => ({ drafts: { ...s.drafts, [community]: d } })),
  clearDraft: (community) => set((s) => { const drafts = { ...s.drafts }; delete drafts[community]; return { drafts } }),
}), {
  name: LIVE ? 'blackstreet-posts-live' : 'blackstreet-posts',
  // images are data URLs; keep only the latest few so storage stays small. Live feeds come from the server.
  partialize: (s) => (LIVE
    ? { drafts: s.drafts }
    : { posts: s.posts.slice(0, 30).map((p, i) => (i < 6 ? p : { ...p, image: undefined })), drafts: s.drafts }) as S,
}))

const EMPTY: MyPost[] = []

/**
 * The posts people wrote in a community: in demo mode the ones saved on this device,
 * in live mode a real-time Firestore subscription (newest 100).
 */
export function useCommunityFeed(cid: string): MyPost[] {
  const local = usePosts((s) => (LIVE ? EMPTY : s.posts))
  const live = usePosts((s) => s.feeds[cid] ?? EMPTY)
  useEffect(() => {
    if (!LIVE || !cid) return
    let off: (() => void) | undefined
    let dead = false
    void (async () => {
      const [{ collection, limit, onSnapshot, orderBy, query }, { auth, db }] = await Promise.all([import('firebase/firestore'), import('@/lib/firebase')])
      if (dead) return
      off = onSnapshot(query(collection(db, 'communities', cid, 'posts'), orderBy('at', 'desc'), limit(100)), (snap) => {
        const me = auth.currentUser?.uid
        const list: MyPost[] = snap.docs.map((d) => {
          const x = d.data()
          const at = x.at?.toMillis?.() ?? Date.now()
          return {
            id: d.id, community: cid, author: x.authorName ?? 'Member', authorId: x.authorId, authorHandle: x.authorHandle, authorAvatar: x.authorAvatar,
            kind: x.kind ?? 'Update', text: x.text ?? '', at, membersOnly: !!x.membersOnly, pinned: !!x.pinned, comments: true,
            image: x.image, file: x.file?.name, fileUrl: x.file?.url, link: x.link, poll: Array.isArray(x.poll) ? x.poll : x.poll?.options, mine: !!me && x.authorId === me,
          }
        })
        usePosts.setState((s) => ({ feeds: { ...s.feeds, [cid]: list } }))
      }, (e) => console.warn('[live] feed listener failed', e))
    })()
    return () => { dead = true; off?.() }
  }, [cid])
  return LIVE ? live : local.filter((p) => p.community === cid)
}

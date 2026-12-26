import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PostKind = 'Update' | 'Signal' | 'Alert' | 'Recap' | 'Poll'
export type MyPost = {
  id: string; community: string; author: string; kind: PostKind; text: string; at: number
  membersOnly: boolean; pinned: boolean; comments: boolean
  image?: string; file?: string; link?: string; poll?: string[]
}
export type Draft = Omit<MyPost, 'id' | 'community' | 'author' | 'at'>

type S = {
  posts: MyPost[]
  drafts: Record<string, Draft>
  publish: (p: Omit<MyPost, 'id' | 'at'>) => MyPost
  saveDraft: (community: string, d: Draft) => void
  clearDraft: (community: string) => void
}

export const POST_MAX = 1000

export const usePosts = create<S>()(persist((set) => ({
  posts: [],
  drafts: {},
  publish: (p) => {
    const post: MyPost = { ...p, id: `post-${Date.now().toString(36)}`, at: Date.now() }
    set((s) => {
      const drafts = { ...s.drafts }
      delete drafts[p.community]
      return { posts: [post, ...s.posts], drafts }
    })
    return post
  },
  saveDraft: (community, d) => set((s) => ({ drafts: { ...s.drafts, [community]: d } })),
  clearDraft: (community) => set((s) => { const drafts = { ...s.drafts }; delete drafts[community]; return { drafts } }),
}), {
  name: 'blackstreet-posts',
  // images are data URLs; keep only the latest few so storage stays small
  partialize: (s) => ({ ...s, posts: s.posts.slice(0, 30).map((p, i) => (i < 6 ? p : { ...p, image: undefined })) }),
}))

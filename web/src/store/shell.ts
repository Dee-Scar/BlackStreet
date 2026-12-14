import { useEffect } from 'react'
import { create } from 'zustand'

type Shell = { title: string; sub?: string }
export const useShell = create<Shell>(() => ({ title: '', sub: '' }))

/** Sets the topbar title + subtitle for the current page */
export function useTitle(title: string, sub?: string) {
  useEffect(() => {
    useShell.setState({ title, sub })
    document.title = `${title} · BlackStreet`
  }, [title, sub])
}

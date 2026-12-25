// All of Stash's data, and every way to change it.
// It's saved on the phone itself (no account, no database yet), using
// Capacitor Preferences. In a normal browser it falls back to localStorage.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Preferences } from '@capacitor/preferences'

export type Group = { id: string; name: string; createdAt: number }
export type LinkItem = {
  id: string
  url: string
  groupId: string
  site: string
  title?: string
  image?: string
  previewTried?: boolean
  addedAt: number
}
type Data = { groups: Group[]; links: LinkItem[]; lastGroupId?: string }

const KEY = 'stash-v1'
const starter: Data = {
  groups: [
    { id: 'g-lockin', name: 'Lock in', createdAt: Date.now() },
    { id: 'g-shopping', name: 'Shopping I want to try', createdAt: Date.now() + 1 },
  ],
  links: [],
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

type Stash = Data & {
  ready: boolean
  addGroup: (name: string) => string
  renameGroup: (id: string, name: string) => void
  deleteGroup: (id: string) => void
  addLink: (link: Omit<LinkItem, 'id' | 'addedAt'>) => string
  updateLink: (id: string, patch: Partial<LinkItem>) => void
  deleteLink: (id: string) => void
}

const StashContext = createContext<Stash | null>(null)

export function StashProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>({ groups: [], links: [] })
  const [ready, setReady] = useState(false)
  const loaded = useRef(false)

  // Load once when the app opens
  useEffect(() => {
    Preferences.get({ key: KEY })
      .then(({ value }) => setData(value ? (JSON.parse(value) as Data) : starter))
      .catch(() => setData(starter))
      .finally(() => {
        loaded.current = true
        setReady(true)
      })
  }, [])

  // Save every time something changes
  useEffect(() => {
    if (loaded.current) Preferences.set({ key: KEY, value: JSON.stringify(data) })
  }, [data])

  const addGroup = useCallback((name: string) => {
    const id = newId()
    setData((d) => ({ ...d, groups: [...d.groups, { id, name: name.trim(), createdAt: Date.now() }] }))
    return id
  }, [])

  const renameGroup = useCallback((id: string, name: string) => {
    setData((d) => ({ ...d, groups: d.groups.map((g) => (g.id === id ? { ...g, name: name.trim() } : g)) }))
  }, [])

  const deleteGroup = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      groups: d.groups.filter((g) => g.id !== id),
      links: d.links.filter((l) => l.groupId !== id),
      lastGroupId: d.lastGroupId === id ? undefined : d.lastGroupId,
    }))
  }, [])

  const addLink = useCallback((link: Omit<LinkItem, 'id' | 'addedAt'>) => {
    const id = newId()
    setData((d) => ({ ...d, links: [{ ...link, id, addedAt: Date.now() }, ...d.links], lastGroupId: link.groupId }))
    return id
  }, [])

  const updateLink = useCallback((id: string, patch: Partial<LinkItem>) => {
    setData((d) => ({ ...d, links: d.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))
  }, [])

  const deleteLink = useCallback((id: string) => {
    setData((d) => ({ ...d, links: d.links.filter((l) => l.id !== id) }))
  }, [])

  const value = useMemo(
    () => ({ ...data, ready, addGroup, renameGroup, deleteGroup, addLink, updateLink, deleteLink }),
    [data, ready, addGroup, renameGroup, deleteGroup, addLink, updateLink, deleteLink],
  )
  return <StashContext.Provider value={value}>{children}</StashContext.Provider>
}

export function useStash() {
  const s = useContext(StashContext)
  if (!s) throw new Error('useStash must be used inside StashProvider')
  return s
}

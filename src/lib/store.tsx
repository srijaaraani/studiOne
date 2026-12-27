// All of Stash's data, and every way to change it.
// A copy is always saved on the phone (Capacitor Preferences), so the app
// works offline. When you're signed in, it's also backed up to Supabase
// and synced with your other devices (see sync.ts).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Preferences } from '@capacitor/preferences'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { syncWithServer } from './sync'

// cover: a picture you chose yourself (a small JPEG, already cropped).
// coverMs: when it last changed, so it syncs on its own.
export type Group = { id: string; name: string; createdAt: number; updatedMs: number; deleted?: boolean; cover?: string; coverMs?: number }
export type LinkItem = {
  id: string
  url: string
  groupId: string
  site: string
  title?: string
  image?: string
  previewTried?: boolean
  cover?: string
  coverMs?: number
  addedAt: number
  updatedMs: number
  deleted?: boolean
}
type Data = { groups: Group[]; links: LinkItem[]; lastGroupId?: string; ownerId?: string }
export type SyncState = 'off' | 'syncing' | 'synced' | 'error'

const KEY = 'stash-v1'
const now = () => Date.now()
const starter = (): Data => ({
  groups: [
    { id: 'g-lockin', name: 'Lock in', createdAt: 1, updatedMs: 1 },
    { id: 'g-shopping', name: 'Shopping I want to try', createdAt: 2, updatedMs: 1 },
  ],
  links: [],
})

// Older saves from before sync didn't have updatedMs, so fill it in
function upgrade(d: Data): Data {
  return {
    ...d,
    groups: d.groups.map((g) => ({ ...g, updatedMs: g.updatedMs ?? g.createdAt ?? 1 })),
    links: d.links.map((l) => ({ ...l, updatedMs: l.updatedMs ?? l.addedAt ?? 1 })),
  }
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

type Stash = {
  groups: Group[]          // only the ones not deleted
  links: LinkItem[]        // only the ones not deleted
  lastGroupId?: string
  ready: boolean
  session: Session | null
  syncState: SyncState
  lastSynced?: number
  syncError?: string
  addGroup: (name: string) => string
  renameGroup: (id: string, name: string) => void
  deleteGroup: (id: string) => void
  addLink: (link: Omit<LinkItem, 'id' | 'addedAt' | 'updatedMs'>) => string
  updateLink: (id: string, patch: Partial<LinkItem>) => void
  deleteLink: (id: string) => void
  setCover: (kind: 'group' | 'link', id: string, cover: string | undefined) => void
  coversSynced: boolean
  syncNow: () => Promise<void>
  signOut: () => Promise<void>
}

const StashContext = createContext<Stash | null>(null)

export function StashProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>({ groups: [], links: [] })
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [syncState, setSyncState] = useState<SyncState>('off')
  const [lastSynced, setLastSynced] = useState<number>()
  const [syncError, setSyncError] = useState<string>()
  const [coversSynced, setCoversSynced] = useState(true)
  const loaded = useRef(false)
  const dataRef = useRef(data)
  useEffect(() => { dataRef.current = data }, [data])
  const dirty = useRef(false)      // local changes not yet sent
  const syncing = useRef(false)

  // Load once when the app opens
  useEffect(() => {
    Preferences.get({ key: KEY })
      .then(({ value }) => setData(value ? upgrade(JSON.parse(value) as Data) : starter()))
      .catch(() => setData(starter()))
      .finally(() => { loaded.current = true; setReady(true) })
  }, [])

  // Save on the phone every time something changes
  useEffect(() => {
    if (loaded.current) Preferences.set({ key: KEY, value: JSON.stringify(data) })
  }, [data])

  // Keep track of who is signed in
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: s }) => setSession(s.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const syncNow = useCallback(async () => {
    if (!supabase || !session || syncing.current) return
    syncing.current = true
    dirty.current = false
    setSyncState('syncing')
    try {
      const snapshot = dataRef.current
      // A different account signed in on this phone: start from their data only
      const mine = !snapshot.ownerId || snapshot.ownerId === session.user.id
      const res = await syncWithServer(mine ? snapshot.groups : [], mine ? snapshot.links : [])
      setData((d) => {
        // Keep anything changed on the phone while the sync was running
        const changedG = d.groups.filter((g) => !snapshot.groups.includes(g))
        const changedL = d.links.filter((l) => !snapshot.links.includes(l))
        const pick = <T extends { id: string }>(base: T[], extra: T[]) => {
          const m = new Map(base.map((x) => [x.id, x]))
          extra.forEach((x) => m.set(x.id, x))
          return [...m.values()]
        }
        if (changedG.length || changedL.length) dirty.current = true
        return { ...d, ownerId: session.user.id, groups: pick(res.groups, changedG), links: pick(res.links, changedL) }
      })
      setCoversSynced(res.coversOn)
      setSyncState('synced')
      setLastSynced(Date.now())
      setSyncError(undefined)
    } catch (e) {
      setSyncState('error')
      setSyncError(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e))
      dirty.current = true
    } finally {
      syncing.current = false
    }
  }, [session])

  // Sync automatically: when you sign in, when the app opens, whenever you
  // come back to it, and every 15 seconds while it's on screen. So changes
  // from your other devices show up on their own, with nothing to tap.
  useEffect(() => {
    if (!ready) return
    if (!session) { setSyncState('off'); return }
    syncNow()
    const onVisible = () => { if (document.visibilityState === 'visible') syncNow() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('online', onVisible)
    const every = window.setInterval(onVisible, 15000)
    const sub = Capacitor.isNativePlatform() ? CapApp.addListener('resume', () => syncNow()) : null
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('online', onVisible)
      window.clearInterval(every)
      sub?.then((s) => s.remove())
    }
  }, [ready, session, syncNow])

  // Sync a moment after each change
  const timer = useRef<number | undefined>(undefined)
  const change = useCallback((fn: (d: Data) => Data) => {
    setData(fn)
    dirty.current = true
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { if (dirty.current) syncNow() }, 1500)
  }, [syncNow])

  const addGroup = useCallback((name: string) => {
    const id = newId()
    change((d) => ({ ...d, groups: [...d.groups, { id, name: name.trim(), createdAt: now(), updatedMs: now() }] }))
    return id
  }, [change])

  const renameGroup = useCallback((id: string, name: string) => {
    change((d) => ({ ...d, groups: d.groups.map((g) => (g.id === id ? { ...g, name: name.trim(), updatedMs: now() } : g)) }))
  }, [change])

  const deleteGroup = useCallback((id: string) => {
    change((d) => ({
      ...d,
      groups: d.groups.map((g) => (g.id === id ? { ...g, deleted: true, updatedMs: now() } : g)),
      links: d.links.map((l) => (l.groupId === id && !l.deleted ? { ...l, deleted: true, updatedMs: now() } : l)),
      lastGroupId: d.lastGroupId === id ? undefined : d.lastGroupId,
    }))
  }, [change])

  const addLink = useCallback((link: Omit<LinkItem, 'id' | 'addedAt' | 'updatedMs'>) => {
    const id = newId()
    change((d) => ({ ...d, links: [{ ...link, id, addedAt: now(), updatedMs: now() }, ...d.links], lastGroupId: link.groupId }))
    return id
  }, [change])

  const updateLink = useCallback((id: string, patch: Partial<LinkItem>) => {
    change((d) => ({ ...d, links: d.links.map((l) => (l.id === id ? { ...l, ...patch, updatedMs: now() } : l)) }))
  }, [change])

  // Set or remove your own cover picture for a group or link
  const setCover = useCallback((kind: 'group' | 'link', id: string, cover: string | undefined) => {
    const t = now()
    change((d) => kind === 'group'
      ? { ...d, groups: d.groups.map((g) => (g.id === id ? { ...g, cover, coverMs: t, updatedMs: t } : g)) }
      : { ...d, links: d.links.map((l) => (l.id === id ? { ...l, cover, coverMs: t, updatedMs: t } : l)) })
  }, [change])

  const deleteLink = useCallback((id: string) => {
    change((d) => ({ ...d, links: d.links.map((l) => (l.id === id ? { ...l, deleted: true, updatedMs: now() } : l)) }))
  }, [change])

  // Signing out sends any last changes, then clears this phone's copy
  const signOut = useCallback(async () => {
    if (!supabase) return
    if (dirty.current) await syncNow()
    await supabase.auth.signOut()
    setData(starter())
    setLastSynced(undefined)
  }, [syncNow])

  const groups = useMemo(() => data.groups.filter((g) => !g.deleted), [data.groups])
  const links = useMemo(() => data.links.filter((l) => !l.deleted), [data.links])

  const value = useMemo(
    () => ({
      groups, links, lastGroupId: data.lastGroupId, ready, session, syncState, lastSynced, syncError,
      addGroup, renameGroup, deleteGroup, addLink, updateLink, deleteLink, setCover, coversSynced, syncNow, signOut,
    }),
    [groups, links, data.lastGroupId, ready, session, syncState, lastSynced, syncError, addGroup, renameGroup, deleteGroup, addLink, updateLink, deleteLink, setCover, coversSynced, syncNow, signOut],
  )
  return <StashContext.Provider value={value}>{children}</StashContext.Provider>
}

export function useStash() {
  const s = useContext(StashContext)
  if (!s) throw new Error('useStash must be used inside StashProvider')
  return s
}

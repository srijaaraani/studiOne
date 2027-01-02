// Mandala, in its own words:
// - Grid: the whole chart on the Mandala page, the main goal in the centre
// - Sub-grid: each of the 8 boxes around the main goal
// - Macro-grid: the 3x3 grid that opens from a sub-grid, with 8 boxes
// - Micro grid: an extra 3x3 grid you can add under any box of a macro-grid
//   (press and hold, or right-click, the box)
//
// Like Stash and Laps, a copy is always kept on the phone, and it's backed
// up and synced when you're signed in (one row per person, newest wins).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Preferences } from '@capacitor/preferences'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { supabase } from './supabase'
import { useStash } from './store'

// micro grid: 8 boxes, if added; done = achieved; microDone = which micro boxes are achieved
export type Item = { text: string; micro?: string[]; done?: boolean; microDone?: boolean[] }
export type Sub = { title: string; items: Item[] }                 // always 8 items
export type Mandala = { goal: string; subs: Sub[]; updatedMs: number } // always 8 subs

// A colour for each sub-goal's place around the centre, like your sketch
export const COLORS = ['#A8C686', '#E3B86A', '#EFA8C8', '#9D96DE', '#F2D98A', '#B8B8B8', '#EE8E8E', '#B09484']
export const CENTER = '#9FD3F2'

const KEY = 'mandala-v1'
const blank8 = () => Array.from({ length: 8 }, () => '')
// Keep only what the chart uses now (older copies had months on items)
const clean = (m: Mandala): Mandala => ({
  goal: m.goal ?? '',
  updatedMs: m.updatedMs ?? 0,
  subs: Array.from({ length: 8 }, (_, i) => {
    const s = m.subs?.[i]
    return {
      title: s?.title ?? '',
      items: Array.from({ length: 8 }, (_, j) => {
        const it = s?.items?.[j]
        const base: Item = it?.micro ? { text: it.text ?? '', micro: Array.from({ length: 8 }, (_, k) => it.micro![k] ?? '') } : { text: it?.text ?? '' }
        if (base.micro && it?.microDone?.some(Boolean)) base.microDone = Array.from({ length: 8 }, (_, k) => !!it.microDone![k])
        return it?.done && base.text ? { ...base, done: true } : base
      }),
    }
  }),
})

const empty = (): Mandala => ({
  goal: '',
  subs: Array.from({ length: 8 }, () => ({ title: '', items: Array.from({ length: 8 }, () => ({ text: '' })) })),
  updatedMs: 0,
})

type Ctx = {
  mandala: Mandala
  mandalaSynced: boolean
  setGoal: (g: string) => void
  setSubTitle: (i: number, t: string) => void
  setItem: (i: number, j: number, patch: Partial<Item>) => void
  addMicro: (i: number, j: number) => void
  removeMicro: (i: number, j: number) => void
  setMicro: (i: number, j: number, k: number, text: string) => void
  setMicroDone: (i: number, j: number, k: number, done: boolean) => void
}
const MandalaContext = createContext<Ctx | null>(null)

const missingTable = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /mandala/.test(e.message ?? ''))

export function MandalaProvider({ children }: { children: ReactNode }) {
  const { session } = useStash()
  const [data, setData] = useState<Mandala>(empty)
  const [owner, setOwner] = useState<string>()
  const [mandalaSynced, setSynced] = useState(true)
  const [ready, setReady] = useState(false)
  const loaded = useRef(false)
  const ref = useRef(data)
  useEffect(() => { ref.current = data }, [data])
  const syncing = useRef(false)

  useEffect(() => {
    Preferences.get({ key: KEY })
      .then(({ value }) => { if (value) { const v = JSON.parse(value); setData(clean(v.mandala ?? v)); setOwner(v.ownerId) } })
      .catch(() => {})
      .finally(() => { loaded.current = true; setReady(true) })
  }, [])
  useEffect(() => {
    if (loaded.current) Preferences.set({ key: KEY, value: JSON.stringify({ mandala: data, ownerId: owner }) })
  }, [data, owner])

  // Newest copy wins: the phone's or the one in the database
  const syncNow = useCallback(async () => {
    if (!supabase || !session || syncing.current) return
    syncing.current = true
    try {
      const mine = !owner || owner === session.user.id
      const local = mine ? ref.current : empty()
      const { data: rows, error } = await supabase.from('mandala').select('data,updated_ms')
      if (error) throw error
      const remote = rows?.[0] as { data: Mandala; updated_ms: number } | undefined
      if (remote && remote.updated_ms > local.updatedMs) {
        if (ref.current.updatedMs <= local.updatedMs) setData(clean({ ...remote.data, updatedMs: remote.updated_ms }))
      } else if (local.updatedMs > 0 && (!remote || local.updatedMs > remote.updated_ms)) {
        const { error: e } = await supabase.from('mandala').upsert({ data: local, updated_ms: local.updatedMs }, { onConflict: 'user_id' })
        if (e) throw e
      }
      setOwner(session.user.id)
      setSynced(true)
    } catch (e) {
      if (missingTable(e as { code?: string; message?: string })) setSynced(false)
    } finally {
      syncing.current = false
    }
  }, [session, owner])

  useEffect(() => {
    if (!ready || !session) return
    syncNow()
    const onVisible = () => { if (document.visibilityState === 'visible') syncNow() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    const every = window.setInterval(onVisible, 15000)
    const sub = Capacitor.isNativePlatform() ? CapApp.addListener('resume', () => syncNow()) : null
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.clearInterval(every)
      sub?.then((s) => s.remove())
    }
  }, [ready, session, syncNow])

  // Signed out: this phone's copy is cleared, like Stash and Laps
  const had = useRef(false)
  useEffect(() => {
    if (session) had.current = true
    else if (had.current) { had.current = false; setData(empty()); setOwner(undefined) }
  }, [session])

  const timer = useRef<number | undefined>(undefined)
  const change = useCallback((fn: (m: Mandala) => Mandala) => {
    setData((m) => ({ ...fn(m), updatedMs: Date.now() }))
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => syncNow(), 1500)
  }, [syncNow])

  const setGoal = useCallback((goal: string) => change((m) => ({ ...m, goal })), [change])
  const setSubTitle = useCallback((i: number, title: string) =>
    change((m) => ({ ...m, subs: m.subs.map((s, k) => (k === i ? { ...s, title } : s)) })), [change])
  const setItem = useCallback((i: number, j: number, patch: Partial<Item>) =>
    change((m) => ({
      ...m,
      subs: m.subs.map((s, k) => (k === i ? { ...s, items: s.items.map((it, n) => (n === j ? { ...it, ...patch } : it)) } : s)),
    })), [change])

  const mapItem = useCallback((i: number, j: number, fn: (it: Item) => Item) =>
    change((m) => ({
      ...m,
      subs: m.subs.map((s, k) => (k === i ? { ...s, items: s.items.map((it, n) => (n === j ? fn(it) : it)) } : s)),
    })), [change])
  const addMicro = useCallback((i: number, j: number) => mapItem(i, j, (it) => (it.micro ? it : { ...it, micro: blank8() })), [mapItem])
  const removeMicro = useCallback((i: number, j: number) => mapItem(i, j, (it) => (it.done ? { text: it.text, done: true } : { text: it.text })), [mapItem])
  const setMicro = useCallback((i: number, j: number, k: number, text: string) =>
    mapItem(i, j, (it) => ({ ...it, micro: (it.micro ?? blank8()).map((t, n) => (n === k ? text : t)) })), [mapItem])
  const setMicroDone = useCallback((i: number, j: number, k: number, done: boolean) =>
    mapItem(i, j, (it) => ({ ...it, microDone: Array.from({ length: 8 }, (_, n) => (n === k ? done : !!it.microDone?.[n])) })), [mapItem])

  const value = useMemo(() => ({ mandala: data, mandalaSynced, setGoal, setSubTitle, setItem, addMicro, removeMicro, setMicro, setMicroDone }),
    [data, mandalaSynced, setGoal, setSubTitle, setItem, addMicro, removeMicro, setMicro, setMicroDone])
  return <MandalaContext.Provider value={value}>{children}</MandalaContext.Provider>
}

export function useMandala() {
  const m = useContext(MandalaContext)
  if (!m) throw new Error('useMandala must be used inside MandalaProvider')
  return m
}

// The 3x3 order: the centre is index 4, the 8 around it fill the rest
export const AROUND = [0, 1, 2, 3, 5, 6, 7, 8]

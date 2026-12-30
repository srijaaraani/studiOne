// Laps: habits and things to learn, stacked up one by one over the year.
// Each lap starts on its own date and runs until its end date, or until
// the end of the plan year (YEAR_END) if it keeps running.
// A lap is either done / not done each day, or has a target, where you
// enter how much you actually did.
//
// Like Stash, a copy is always kept on the phone, and it's backed up and
// synced when you're signed in (see lapsSync.ts).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Preferences } from '@capacitor/preferences'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { supabase } from './supabase'
import { useStash, newId } from './store'
import { syncLaps, missingTable } from './lapsSync'
import { YEAR_END } from './days'

export type Lap = {
  id: string
  title: string
  kind: 'check' | 'target'
  target?: number
  unit?: string           // like "steps" or "minutes"
  start: string           // "2027-01-04"
  end?: string            // none = keeps running until YEAR_END
  order: number
  createdAt: number
  updatedMs: number
  deleted?: boolean
  log: Record<string, number>   // day -> 1 for done, or the amount done
}
export type LapDraft = Pick<Lap, 'title' | 'kind' | 'target' | 'unit' | 'start' | 'end'>

const KEY = 'laps-v1'
type Data = { laps: Lap[]; ownerId?: string }

export const endOf = (l: Lap) => l.end ?? YEAR_END
export const isOn = (l: Lap, day: string) => l.start <= day && day <= endOf(l)
export const isDone = (l: Lap, day: string) => {
  const v = l.log[day]
  if (v === undefined) return false
  return l.kind === 'check' ? v >= 1 : v >= (l.target ?? 0)
}

// How much of a lap got done on a day, from 0 to 1.
// Done or not counts as 1 or 0; a target counts the share reached, up to 1.
export function lapScore(l: Lap, day: string) {
  const v = l.log[day]
  if (v === undefined) return 0
  if (l.kind === 'check') return v >= 1 ? 1 : 0
  return l.target ? Math.min(1, v / l.target) : 0
}

// A day's progress across every lap running that day
export function dayProgress(laps: Lap[], day: string) {
  const on = laps.filter((l) => isOn(l, day))
  const done = on.filter((l) => isDone(l, day)).length
  const score = on.length ? on.reduce((s, l) => s + lapScore(l, day), 0) / on.length : 0
  return { total: on.length, done, score }
}

type Laps = {
  laps: Lap[]                  // not deleted, in your order
  lapsSynced: boolean          // false until the laps table exists in the database
  addLap: (d: LapDraft) => void
  editLap: (id: string, d: LapDraft) => void
  deleteLap: (id: string) => void
  setLog: (id: string, day: string, value: number | undefined) => void
  moveLap: (id: string, dir: -1 | 1) => void
}

const LapsContext = createContext<Laps | null>(null)

export function LapsProvider({ children }: { children: ReactNode }) {
  const { session } = useStash()
  const [data, setData] = useState<Data>({ laps: [] })
  const [lapsSynced, setLapsSynced] = useState(true)
  const loaded = useRef(false)
  const dataRef = useRef(data)
  useEffect(() => { dataRef.current = data }, [data])
  const dirty = useRef(false)
  const syncing = useRef(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    Preferences.get({ key: KEY })
      .then(({ value }) => { if (value) setData(JSON.parse(value) as Data) })
      .catch(() => {})
      .finally(() => { loaded.current = true; setReady(true) })
  }, [])

  useEffect(() => {
    if (loaded.current) Preferences.set({ key: KEY, value: JSON.stringify(data) })
  }, [data])

  const syncNow = useCallback(async () => {
    if (!supabase || !session || syncing.current) return
    syncing.current = true
    dirty.current = false
    try {
      const snapshot = dataRef.current
      const mine = !snapshot.ownerId || snapshot.ownerId === session.user.id
      const merged = await syncLaps(mine ? snapshot.laps : [])
      setData((d) => {
        const changed = d.laps.filter((l) => !snapshot.laps.includes(l))
        const m = new Map(merged.map((l) => [l.id, l]))
        changed.forEach((l) => m.set(l.id, l))
        if (changed.length) dirty.current = true
        return { ownerId: session.user.id, laps: [...m.values()] }
      })
      setLapsSynced(true)
    } catch (e) {
      // Until the laps table is added, Laps just stays on this phone
      if (missingTable(e as { code?: string; message?: string })) setLapsSynced(false)
      dirty.current = true
    } finally {
      syncing.current = false
    }
  }, [session])

  // Same rhythm as Stash: on sign-in, on open, on coming back, every 15 seconds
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

  // Signed out: this phone's copy is cleared, like Stash
  const hadSession = useRef(false)
  useEffect(() => {
    if (session) hadSession.current = true
    else if (hadSession.current) { hadSession.current = false; setData({ laps: [] }) }
  }, [session])

  const timer = useRef<number | undefined>(undefined)
  const change = useCallback((fn: (d: Data) => Data) => {
    setData(fn)
    dirty.current = true
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { if (dirty.current) syncNow() }, 1500)
  }, [syncNow])

  const clean = (d: LapDraft): LapDraft => ({
    title: d.title.trim(), kind: d.kind, start: d.start,
    end: d.end || undefined,
    target: d.kind === 'target' ? d.target : undefined,
    unit: d.kind === 'target' ? (d.unit?.trim() || undefined) : undefined,
  })

  const addLap = useCallback((d: LapDraft) => {
    const t = Date.now()
    change((x) => {
      const order = x.laps.reduce((m, l) => Math.max(m, l.order), 0) + 1
      return { ...x, laps: [...x.laps, { ...clean(d), id: newId(), order, createdAt: t, updatedMs: t, log: {} }] }
    })
  }, [change])

  const editLap = useCallback((id: string, d: LapDraft) => {
    change((x) => ({ ...x, laps: x.laps.map((l) => (l.id === id ? { ...l, ...clean(d), updatedMs: Date.now() } : l)) }))
  }, [change])

  const deleteLap = useCallback((id: string) => {
    change((x) => ({ ...x, laps: x.laps.map((l) => (l.id === id ? { ...l, deleted: true, updatedMs: Date.now() } : l)) }))
  }, [change])

  const setLog = useCallback((id: string, day: string, value: number | undefined) => {
    change((x) => ({
      ...x,
      laps: x.laps.map((l) => {
        if (l.id !== id) return l
        const log = { ...l.log }
        if (value === undefined) delete log[day]
        else log[day] = value
        return { ...l, log, updatedMs: Date.now() }
      }),
    }))
  }, [change])

  // Swap a lap with the one above or below it
  const moveLap = useCallback((id: string, dir: -1 | 1) => {
    change((x) => {
      const list = x.laps.filter((l) => !l.deleted).sort((a, b) => a.order - b.order)
      const i = list.findIndex((l) => l.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= list.length) return x
      const a = list[i], b = list[j], t = Date.now()
      return {
        ...x,
        laps: x.laps.map((l) => l.id === a.id ? { ...l, order: b.order, updatedMs: t }
          : l.id === b.id ? { ...l, order: a.order, updatedMs: t } : l),
      }
    })
  }, [change])

  const laps = useMemo(() => data.laps.filter((l) => !l.deleted).sort((a, b) => a.order - b.order), [data.laps])
  const value = useMemo(() => ({ laps, lapsSynced, addLap, editLap, deleteLap, setLog, moveLap }),
    [laps, lapsSynced, addLap, editLap, deleteLap, setLog, moveLap])
  return <LapsContext.Provider value={value}>{children}</LapsContext.Provider>
}

export function useLaps() {
  const l = useContext(LapsContext)
  if (!l) throw new Error('useLaps must be used inside LapsProvider')
  return l
}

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
import { YEAR_END, addDays, parse, ymd, today } from './days'

export type Lap = {
  id: string
  title: string
  kind: 'check' | 'target'
  target?: number         // the target now
  targets?: Record<string, number>  // target history: day it started -> target (see targetOn)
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
// The target that held on a day. When a target changes, days before the
// change keep the old target and only days from the change on use the new one.
export function targetOn(l: Lap, day: string) {
  const h = l.targets
  if (!h) return l.target ?? 0
  const keys = Object.keys(h).sort()
  if (!keys.length) return l.target ?? 0
  let t = h[keys[0]]
  for (const k of keys) { if (k <= day) t = h[k]; else break }
  return t
}

export const isDone = (l: Lap, day: string) => {
  const v = l.log[day]
  if (v === undefined) return false
  return l.kind === 'check' ? v >= 1 : v >= targetOn(l, day)
}

// How much of a lap got done on a day, from 0 to 1.
// Done or not counts as 1 or 0; a target counts the share reached, up to 1.
export function lapScore(l: Lap, day: string) {
  const v = l.log[day]
  if (v === undefined) return 0
  if (l.kind === 'check') return v >= 1 ? 1 : 0
  const t = targetOn(l, day)
  return t ? Math.min(1, v / t) : 0
}

// A day's progress across every lap running that day
export function dayProgress(laps: Lap[], day: string) {
  const on = laps.filter((l) => isOn(l, day))
  const done = on.filter((l) => isDone(l, day)).length
  const score = on.length ? on.reduce((s, l) => s + lapScore(l, day), 0) / on.length : 0
  return { total: on.length, done, score }
}

// Days in a row you showed up for a lap, counting back from yesterday,
// plus today once it's done. Doing part of a target counts.
// Today not done yet doesn't break it: the day isn't over.
export function lapStreak(l: Lap, day: string) {
  let n = lapScore(l, day) > 0 ? 1 : 0
  for (let d = addDays(day, -1); d >= l.start; d = addDays(d, -1)) {
    if (lapScore(l, d) > 0) n++
    else break
  }
  return n
}

// Monday of the week a day falls in
const weekStart = (day: string) => { const d = parse(day); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d) }

// A week is kept when no lap was missed two days in a row (never miss twice).
// Counts kept weeks in a row up to this week; this week counts once it has
// any lap running, judged on the days so far (today only if done).
export function weekStreak(laps: Lap[], day: string) {
  const missed = (l: Lap, d: string) => isOn(l, d) && lapScore(l, d) === 0 && (d < day)
  const kept = (from: string, to: string) => {
    let any = false
    for (let d = from; d <= to; d = addDays(d, 1)) {
      for (const l of laps) {
        if (isOn(l, d)) any = true
        // A miss on the first day of a week counts with the last day of the week before
        if (missed(l, d) && missed(l, addDays(d, -1))) return { any, ok: false }
      }
    }
    return { any, ok: true }
  }
  let n = 0
  for (let w = weekStart(day); ; w = addDays(w, -7)) {
    const end = w === weekStart(day) ? day : addDays(w, 6)
    const r = kept(w, end)
    if (!r.any) break
    if (!r.ok) break
    n++
    if (n > 60) break
  }
  return n
}

type Laps = {
  laps: Lap[]                  // not deleted, in your order
  lapsSynced: boolean          // false until the laps table exists in the database
  addLap: (d: LapDraft) => void
  editLap: (id: string, d: LapDraft) => void
  deleteLap: (id: string) => void
  setLog: (id: string, day: string, value: number | undefined) => void
  moveLap: (id: string, dir: -1 | 1) => void
  reorderLap: (id: string, toId: string) => void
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

  // A new target counts from today on; earlier days keep the target they had.
  // Before the lap has started, or on its first day, it simply replaces it.
  const nextTargets = (l: Lap, d: LapDraft): Lap['targets'] => {
    if (d.kind !== 'target' || l.kind !== 'target') return undefined
    const from = today()
    if (from <= d.start) return undefined
    const had = l.targets && Object.keys(l.targets).length ? l.targets : { [l.start]: l.target ?? 0 }
    if (d.target === targetOn(l, from)) return l.targets
    return { ...had, [from]: d.target ?? 0 }
  }
  const editLap = useCallback((id: string, d: LapDraft) => {
    change((x) => ({
      ...x,
      laps: x.laps.map((l) => (l.id === id ? { ...l, ...clean(d), targets: nextTargets(l, clean(d)), updatedMs: Date.now() } : l)),
    }))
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
  // Drag and drop: the dragged lap takes the place of the one it's dropped on
  const reorderLap = useCallback((id: string, toId: string) => {
    if (id === toId) return
    change((x) => {
      const list = x.laps.filter((l) => !l.deleted).sort((a, b) => a.order - b.order)
      const from = list.findIndex((l) => l.id === id), to = list.findIndex((l) => l.id === toId)
      if (from < 0 || to < 0) return x
      const moved = [...list]
      const [it] = moved.splice(from, 1)
      moved.splice(to, 0, it)
      const next = new Map(moved.map((l, n) => [l.id, n]))
      const t = Date.now()
      return { ...x, laps: x.laps.map((l) => (next.has(l.id) && next.get(l.id) !== l.order ? { ...l, order: next.get(l.id)!, updatedMs: t } : l)) }
    })
  }, [change])

  const value = useMemo(() => ({ laps, lapsSynced, addLap, editLap, deleteLap, setLog, moveLap, reorderLap }),
    [laps, lapsSynced, addLap, editLap, deleteLap, setLog, moveLap, reorderLap])
  return <LapsContext.Provider value={value}>{children}</LapsContext.Provider>
}

export function useLaps() {
  const l = useContext(LapsContext)
  if (!l) throw new Error('useLaps must be used inside LapsProvider')
  return l
}

// How a lap has gone so far, for its Lap-wise page. Counted from the day it
// started up to today (or the day it ended). Showing up counts: a target lap
// counts every day something was marked, whether or not the target was hit.
export type TargetSpan = { target: number; from: string; to?: string; marked: number; hit: number; days: number }
export function lapStats(l: Lap, day: string) {
  const until = endOf(l) < day ? endOf(l) : day
  const started = l.start <= day
  let days = 0, marked = 0, best = 0, run = 0
  if (started) {
    for (let d = l.start; d <= until; d = addDays(d, 1)) {
      days++
      if ((l.log[d] ?? 0) > 0) { marked++; run++; best = Math.max(best, run) } else run = 0
    }
  }
  // One line per target the lap has had, oldest first
  const spans: TargetSpan[] = []
  if (l.kind === 'target' && started) {
    const h = l.targets && Object.keys(l.targets).length ? l.targets : { [l.start]: l.target ?? 0 }
    const keys = Object.keys(h).sort().filter((k) => k <= until)
    keys.forEach((k, i) => {
      const from = k < l.start ? l.start : k
      const next = keys[i + 1]
      const to = next ? addDays(next, -1) : until
      let n = 0, m = 0, hit = 0
      for (let d = from; d <= to; d = addDays(d, 1)) {
        n++
        const v = l.log[d] ?? 0
        if (v > 0) { m++; if (v >= h[k]) hit++ }
      }
      spans.push({ target: h[k], from, to: next ? to : undefined, marked: m, hit, days: n })
    })
  }
  return { started, days, marked, best, current: lapStreak(l, day), spans }
}

// A lap shows in Lap-wise once it has been marked at least once
export const everMarked = (l: Lap) => Object.values(l.log).some((v) => v > 0)

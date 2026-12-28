// Backup and sync for Laps, the same way as Stash (see sync.ts): the phone
// keeps its own copy, and for each lap the most recently changed version wins.
// A lap's daily log travels with it as one piece.
import { supabase } from './supabase'
import type { Lap } from './laps'

type LapRow = {
  id: string; title: string; kind: string; target: number | null; unit: string | null
  start_date: string; end_date: string | null; sort: number
  created_at: number; updated_ms: number; deleted: boolean; log: Record<string, number> | null
}

const toLap = (r: LapRow): Lap => ({
  id: r.id, title: r.title, kind: r.kind === 'target' ? 'target' : 'check',
  target: r.target ?? undefined, unit: r.unit ?? undefined,
  start: r.start_date, end: r.end_date ?? undefined, order: r.sort,
  createdAt: r.created_at, updatedMs: r.updated_ms, deleted: r.deleted, log: r.log ?? {},
})
const fromLap = (l: Lap): LapRow => ({
  id: l.id, title: l.title, kind: l.kind, target: l.target ?? null, unit: l.unit ?? null,
  start_date: l.start, end_date: l.end ?? null, sort: l.order,
  created_at: l.createdAt, updated_ms: l.updatedMs, deleted: !!l.deleted, log: l.log,
})

// The laps table hasn't been made in the database yet
export const missingTable = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /laps/.test(e.message ?? ''))

export async function syncLaps(local: Lap[]): Promise<Lap[]> {
  if (!supabase) throw new Error('Sync is not set up')
  const { data, error } = await supabase.from('laps').select('*')
  if (error) throw error
  const byId = new Map((data as LapRow[]).map((r) => [r.id, toLap(r)]))
  const toPush: Lap[] = []
  for (const l of local) {
    const r = byId.get(l.id)
    if (!r || l.updatedMs > r.updatedMs) { byId.set(l.id, l); toPush.push(l) }
  }
  if (toPush.length) {
    const { error: e } = await supabase.from('laps').upsert(toPush.map(fromLap), { onConflict: 'user_id,id' })
    if (e) throw e
  }
  return [...byId.values()].sort((a, b) => a.order - b.order)
}

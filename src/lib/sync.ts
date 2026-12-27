// Backup and sync. The phone keeps its own copy of everything, so the app
// works offline. When you're signed in, the two copies are merged:
// for each group or link, whichever version was changed most recently wins.
// Deleted items are kept as hidden "deleted" markers so the deletion
// reaches your other devices too.
//
// Custom cover pictures are synced on their own: each item says when its
// cover last changed (cover_ms), and the picture itself is only downloaded
// or uploaded when that changes, so the sync every 15 seconds stays light.
import { supabase } from './supabase'
import type { Group, LinkItem } from './store'

type GroupRow = { id: string; name: string; created_at: number; updated_ms: number; deleted: boolean; cover_ms?: number }
type LinkRow = {
  id: string; group_id: string; url: string; site: string; title: string | null; image: string | null
  added_at: number; updated_ms: number; deleted: boolean; cover_ms?: number
}
type CoverRow = { id: string; cover: string | null; cover_ms: number }

const toGroup = (r: GroupRow): Group => ({
  id: r.id, name: r.name, createdAt: r.created_at, updatedMs: r.updated_ms, deleted: r.deleted, coverMs: r.cover_ms ?? 0,
})
const fromGroup = (g: Group): GroupRow => ({ id: g.id, name: g.name, created_at: g.createdAt, updated_ms: g.updatedMs, deleted: !!g.deleted })
const toLink = (r: LinkRow): LinkItem => ({
  id: r.id, groupId: r.group_id, url: r.url, site: r.site, title: r.title ?? undefined, image: r.image ?? undefined,
  addedAt: r.added_at, updatedMs: r.updated_ms, deleted: r.deleted, previewTried: true, coverMs: r.cover_ms ?? 0,
})
const fromLink = (l: LinkItem): LinkRow => ({
  id: l.id, group_id: l.groupId, url: l.url, site: l.site, title: l.title ?? null, image: l.image ?? null,
  added_at: l.addedAt, updated_ms: l.updatedMs, deleted: !!l.deleted,
})

type Item = { id: string; updatedMs: number; cover?: string; coverMs?: number }

// Merges two lists by id, keeping the newer version of each item, and the
// newer cover of each item on its own. Returns what to send up and which
// covers to download.
export function merge<T extends Item>(local: T[], remote: T[], coversOn: boolean) {
  const localById = new Map(local.map((l) => [l.id, l]))
  const remoteCoverMs = new Map(remote.map((r) => [r.id, r.coverMs ?? 0]))
  const byId = new Map(remote.map((r) => [r.id, r]))
  const toPush: T[] = []
  for (const l of local) {
    const r = byId.get(l.id)
    if (!r || l.updatedMs > r.updatedMs) {
      byId.set(l.id, l)
      toPush.push(l)
    }
  }
  const coverUp: T[] = []
  const coverDown: string[] = []
  for (const [id, item] of byId) {
    const l = localById.get(id)
    const lMs = l?.coverMs ?? 0
    const rMs = coversOn ? (remoteCoverMs.get(id) ?? 0) : lMs
    let merged = item
    if (lMs >= rMs) {
      merged = { ...item, cover: l?.cover, coverMs: lMs }
      if (coversOn && lMs > rMs) coverUp.push(merged)
    } else {
      merged = { ...item, coverMs: rMs }
      coverDown.push(id)
    }
    byId.set(id, merged)
  }
  return { byId, toPush, coverUp, coverDown }
}

const missingColumn = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === '42703' || /cover/.test(e.message ?? ''))

const chunks = <T,>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size))

export async function syncWithServer(groups: Group[], links: LinkItem[]) {
  if (!supabase) throw new Error('Sync is not set up')
  const sb = supabase
  const gCols = 'id,name,created_at,updated_ms,deleted'
  const lCols = 'id,group_id,url,site,title,image,added_at,updated_ms,deleted'
  type Res = { data: unknown[] | null; error: { code?: string; message?: string } | null }
  const fetchAll = (withCovers: boolean) => Promise.all([
    sb.from('groups').select(withCovers ? gCols + ',cover_ms' : gCols) as unknown as Promise<Res>,
    sb.from('links').select(withCovers ? lCols + ',cover_ms' : lCols) as unknown as Promise<Res>,
  ])
  let coversOn = true
  let [g, l] = await fetchAll(true)
  // Covers need two extra columns in the database. Until they're added,
  // keep syncing everything else and keep covers on this device only.
  if (missingColumn(g.error) || missingColumn(l.error)) {
    coversOn = false
    ;[g, l] = await fetchAll(false)
  }
  if (g.error) throw g.error
  if (l.error) throw l.error

  const gm = merge(groups, (g.data as unknown as GroupRow[]).map(toGroup), coversOn)
  const lm = merge(links, (l.data as unknown as LinkRow[]).map(toLink), coversOn)

  // Download covers that changed on another device
  const download = async (table: 'groups' | 'links', ids: string[], into: Map<string, Item>) => {
    for (const part of chunks(ids, 20)) {
      const { data, error } = await sb.from(table).select('id,cover,cover_ms').in('id', part)
      if (error) throw error
      for (const r of data as CoverRow[]) {
        const item = into.get(r.id)
        if (item) into.set(r.id, { ...item, cover: r.cover ?? undefined, coverMs: r.cover_ms })
      }
    }
  }
  await download('groups', gm.coverDown, gm.byId as Map<string, Item>)
  await download('links', lm.coverDown, lm.byId as Map<string, Item>)

  // Send up changes: plain changes first, then items whose cover changed here
  const upGroups = gm.toPush.filter((x) => !gm.coverUp.some((c) => c.id === x.id))
  const upLinks = lm.toPush.filter((x) => !lm.coverUp.some((c) => c.id === x.id))
  if (upGroups.length) {
    const { error } = await sb.from('groups').upsert(upGroups.map(fromGroup), { onConflict: 'user_id,id' })
    if (error) throw error
  }
  if (upLinks.length) {
    const { error } = await sb.from('links').upsert(upLinks.map(fromLink), { onConflict: 'user_id,id' })
    if (error) throw error
  }
  for (const part of chunks(gm.coverUp, 10)) {
    const rows = part.map((x) => ({ ...fromGroup(x), cover: x.cover ?? null, cover_ms: x.coverMs ?? 0 }))
    const { error } = await sb.from('groups').upsert(rows, { onConflict: 'user_id,id' })
    if (error) throw error
  }
  for (const part of chunks(lm.coverUp, 10)) {
    const rows = part.map((x) => ({ ...fromLink(x), cover: x.cover ?? null, cover_ms: x.coverMs ?? 0 }))
    const { error } = await sb.from('links').upsert(rows, { onConflict: 'user_id,id' })
    if (error) throw error
  }

  return {
    groups: [...gm.byId.values()].sort((a, b) => a.createdAt - b.createdAt),
    links: [...lm.byId.values()].sort((a, b) => b.addedAt - a.addedAt),
    coversOn,
  }
}

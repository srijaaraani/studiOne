// Backup and sync. The phone keeps its own copy of everything, so the app
// works offline. When you're signed in, the two copies are merged:
// for each group or link, whichever version was changed most recently wins.
// Deleted items are kept as hidden "deleted" markers so the deletion
// reaches your other devices too.
import { supabase } from './supabase'
import type { Group, LinkItem } from './store'

type GroupRow = { id: string; name: string; created_at: number; updated_ms: number; deleted: boolean }
type LinkRow = {
  id: string; group_id: string; url: string; site: string; title: string | null; image: string | null
  added_at: number; updated_ms: number; deleted: boolean
}

const toGroup = (r: GroupRow): Group => ({ id: r.id, name: r.name, createdAt: r.created_at, updatedMs: r.updated_ms, deleted: r.deleted })
const fromGroup = (g: Group): GroupRow => ({ id: g.id, name: g.name, created_at: g.createdAt, updated_ms: g.updatedMs, deleted: !!g.deleted })
const toLink = (r: LinkRow): LinkItem => ({
  id: r.id, groupId: r.group_id, url: r.url, site: r.site, title: r.title ?? undefined, image: r.image ?? undefined,
  addedAt: r.added_at, updatedMs: r.updated_ms, deleted: r.deleted, previewTried: true,
})
const fromLink = (l: LinkItem): LinkRow => ({
  id: l.id, group_id: l.groupId, url: l.url, site: l.site, title: l.title ?? null, image: l.image ?? null,
  added_at: l.addedAt, updated_ms: l.updatedMs, deleted: !!l.deleted,
})

// Merges two lists by id, keeping the newer version of each item.
// Also returns the local items the server doesn't have yet (or has older).
function merge<T extends { id: string; updatedMs: number }>(local: T[], remote: T[]) {
  const byId = new Map(remote.map((r) => [r.id, r]))
  const toPush: T[] = []
  for (const l of local) {
    const r = byId.get(l.id)
    if (!r || l.updatedMs > r.updatedMs) {
      byId.set(l.id, l)
      toPush.push(l)
    }
  }
  return { merged: [...byId.values()], toPush }
}

export async function syncWithServer(groups: Group[], links: LinkItem[]) {
  if (!supabase) throw new Error('Sync is not set up')
  const [g, l] = await Promise.all([
    supabase.from('groups').select('id,name,created_at,updated_ms,deleted'),
    supabase.from('links').select('id,group_id,url,site,title,image,added_at,updated_ms,deleted'),
  ])
  if (g.error) throw g.error
  if (l.error) throw l.error

  const gm = merge(groups, (g.data as GroupRow[]).map(toGroup))
  const lm = merge(links, (l.data as LinkRow[]).map(toLink))

  if (gm.toPush.length) {
    const { error } = await supabase.from('groups').upsert(gm.toPush.map(fromGroup), { onConflict: 'user_id,id' })
    if (error) throw error
  }
  if (lm.toPush.length) {
    const { error } = await supabase.from('links').upsert(lm.toPush.map(fromLink), { onConflict: 'user_id,id' })
    if (error) throw error
  }

  return {
    groups: gm.merged.sort((a, b) => a.createdAt - b.createdAt),
    links: lm.merged.sort((a, b) => b.addedAt - a.addedAt),
  }
}

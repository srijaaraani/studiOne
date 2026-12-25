// One group: its saved links as cards. Tap a card to open the link,
// tap ⋯ to move it, copy it or delete it.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStash, type LinkItem } from '../lib/store'
import { openLink } from '../lib/links'
import Thumb from '../components/Thumb'
import Sheet from '../components/Sheet'
import NameSheet from '../components/NameSheet'

export default function GroupScreen({ onAdd, toast }: { onAdd: () => void; toast: (msg: string) => void }) {
  const { id } = useParams()
  const nav = useNavigate()
  const { groups, links, renameGroup, deleteGroup, updateLink, deleteLink } = useStash()
  const group = groups.find((g) => g.id === id)
  const items = links.filter((l) => l.groupId === id)
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [active, setActive] = useState<LinkItem | null>(null)
  const [moving, setMoving] = useState(false)

  if (!group) {
    return (
      <div className="screen">
        <header className="topbar"><button className="icon-btn" onClick={() => nav('/')} aria-label="Back">‹</button></header>
        <p className="muted">This group doesn't exist anymore.</p>
      </div>
    )
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back">‹</button>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Group options">⋯</button>
      </header>

      <div className="screen-head">
        <h1>{group.name}</h1>
        <p className="muted">{items.length === 1 ? '1 link' : `${items.length} links`}</p>
      </div>

      {items.length === 0 ? (
        <div className="hint">Nothing here yet. Share a link to studiOne and pick this group.</div>
      ) : (
        <div className="link-grid">
          {items.map((l) => (
            <article key={l.id} className="link-card">
              <button className="link-open" onClick={() => openLink(l.url)}>
                <Thumb image={l.image} site={l.site} className="link-thumb" />
                <span className="link-title">{l.title || l.site}</span>
              </button>
              <div className="link-foot">
                <span className="muted small">{l.site}</span>
                <button className="icon-btn icon-sm" aria-label="Link options" onClick={() => setActive(l)}>⋯</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <button className="fab" type="button" aria-label="Add a link" onClick={onAdd}>+</button>

      {menu && (
        <Sheet title={group.name} onClose={() => setMenu(false)}>
          <button className="list-btn" onClick={() => { setMenu(false); setRenaming(true) }}>Rename group</button>
          <button className="list-btn danger" onClick={() => { setMenu(false); setConfirmDelete(true) }}>Delete group</button>
        </Sheet>
      )}
      {renaming && (
        <NameSheet title="Rename group" initial={group.name} action="Save" onClose={() => setRenaming(false)}
          onSave={(name) => { renameGroup(group.id, name); setRenaming(false) }} />
      )}
      {confirmDelete && (
        <Sheet title={`Delete ${group.name}?`} onClose={() => setConfirmDelete(false)}>
          <p className="muted">{items.length ? `Its ${items.length} saved ${items.length === 1 ? 'link goes' : 'links go'} too. This can't be undone.` : "It's empty, so nothing else is lost."}</p>
          <button className="btn btn-danger btn-full" onClick={() => { deleteGroup(group.id); nav('/', { replace: true }); toast('Group deleted') }}>Delete</button>
          <button className="btn btn-ghost btn-full" onClick={() => setConfirmDelete(false)}>Cancel</button>
        </Sheet>
      )}
      {active && !moving && (
        <Sheet title={active.title || active.site} onClose={() => setActive(null)}>
          <button className="list-btn" onClick={() => { openLink(active.url); setActive(null) }}>Open link</button>
          <button className="list-btn" onClick={() => setMoving(true)}>Move to another group</button>
          <button className="list-btn" onClick={() => {
            navigator.clipboard?.writeText(active.url).then(() => toast('Link copied')).catch(() => toast("Couldn't copy"))
            setActive(null)
          }}>Copy link</button>
          <button className="list-btn danger" onClick={() => { deleteLink(active.id); setActive(null); toast('Link deleted') }}>Delete link</button>
        </Sheet>
      )}
      {active && moving && (
        <Sheet title="Move to" onClose={() => { setMoving(false); setActive(null) }}>
          {groups.filter((g) => g.id !== group.id).map((g) => (
            <button key={g.id} className="list-btn" onClick={() => {
              updateLink(active.id, { groupId: g.id }); setMoving(false); setActive(null); toast(`Moved to ${g.name}`)
            }}>{g.name}</button>
          ))}
          {groups.length < 2 && <p className="muted">Make another group first.</p>}
        </Sheet>
      )}
    </div>
  )
}

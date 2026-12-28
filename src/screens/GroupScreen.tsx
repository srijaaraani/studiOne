// One group: its saved links as cards. Tap a card to open the link.
// Press and hold a card (or tap ⋯) to open, copy, move or delete it,
// or to start selecting several links at once.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStash, type LinkItem } from '../lib/store'
import { cleanTitle, openLink } from '../lib/links'
import { useLongPress } from '../hooks/useLongPress'
import Thumb from '../components/Thumb'
import Sheet from '../components/Sheet'
import GroupActions from '../components/GroupActions'
import LinkActions from '../components/LinkActions'
import MovePicker from '../components/MovePicker'
import SelectBar from '../components/SelectBar'
import { IconBack, IconCheck, IconCopy, IconMore, IconMove, IconTrash } from '../components/icons'

function LinkCard({ link, selecting, selected, onOptions, onToggle }: {
  link: LinkItem; selecting: boolean; selected: boolean; onOptions: () => void; onToggle: () => void
}) {
  const hold = useLongPress(selecting ? onToggle : onOptions)
  return (
    <article className={`link-card ${selected ? 'is-selected' : ''}`} {...hold}>
      <button className="link-open" onClick={() => (selecting ? onToggle() : openLink(link.url))}>
        <Thumb key={link.cover || link.image} image={link.cover || link.image} site={link.site} className="link-thumb" whole />
        <span className="link-title">{cleanTitle(link.title) || link.site}</span>
      </button>
      {selecting && <span className={`check ${selected ? 'check-on' : ''}`}>{selected && <IconCheck width={14} height={14} />}</span>}
      <div className="link-foot">
        <span className="muted small">{link.site.split('.').flatMap((part, i) => (i ? [<wbr key={i} />, '.' + part] : [part]))}</span>
        {!selecting && <button className="icon-btn icon-sm" aria-label="Link options" onClick={onOptions}><IconMore width={18} height={18} /></button>}
      </div>
    </article>
  )
}

export default function GroupScreen({ onAdd, toast }: { onAdd: () => void; toast: (msg: string) => void }) {
  const { id } = useParams()
  const nav = useNavigate()
  const { groups, links, updateLink, deleteLink } = useStash()
  const group = groups.find((g) => g.id === id)
  const items = links.filter((l) => l.groupId === id)
  const [menu, setMenu] = useState(false)
  const [active, setActive] = useState<LinkItem | null>(null)
  const [selected, setSelected] = useState<Set<string> | null>(null)
  const [bulk, setBulk] = useState<null | 'move' | 'delete'>(null)

  if (!group) {
    return (
      <div className="screen">
        <header className="topbar"><button className="icon-btn back-btn" onClick={() => nav('/stash')} aria-label="Back"><IconBack /></button></header>
        <p className="muted">This group doesn't exist anymore.</p>
      </div>
    )
  }

  const selecting = selected !== null
  const toggle = (lid: string) => setSelected((s) => {
    const n = new Set(s ?? [])
    if (n.has(lid)) n.delete(lid)
    else n.add(lid)
    return n
  })
  const picked = items.filter((l) => selected?.has(l.id))
  const done = (msg: string) => { setSelected(null); setBulk(null); toast(msg) }
  const plural = (n: number) => (n === 1 ? '1 link' : `${n} links`)

  return (
    <div className="screen">
      <header className="topbar">
        <button className="icon-btn back-btn" onClick={() => (selecting ? setSelected(null) : nav(-1))} aria-label="Back"><IconBack /></button>
        {selecting ? (
          <button className="text-btn" onClick={() => setSelected(new Set(picked.length === items.length ? [] : items.map((l) => l.id)))}>
            {picked.length === items.length ? 'Select none' : 'Select all'}
          </button>
        ) : (
          <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Group options"><IconMore /></button>
        )}
      </header>

      <div className="screen-head">
        <h1>{group.name}</h1>
        <p className="muted">{plural(items.length)}</p>
      </div>

      {items.length === 0 ? (
        <div className="hint">Nothing here yet. Share a link to studiOne and pick this group.</div>
      ) : (
        <div className="link-grid">
          {items.map((l) => (
            <LinkCard key={l.id} link={l} selecting={selecting} selected={!!selected?.has(l.id)}
              onOptions={() => setActive(l)} onToggle={() => toggle(l.id)} />
          ))}
        </div>
      )}

      {selecting ? (
        <SelectBar count={picked.length} onCancel={() => setSelected(null)} actions={[
          { label: 'Copy links', icon: <IconCopy />, onClick: () => {
            navigator.clipboard?.writeText(picked.map((l) => l.url).join('\n'))
              .then(() => done(`${plural(picked.length)} copied`)).catch(() => toast("Couldn't copy"))
          } },
          { label: 'Move to another group', icon: <IconMove />, onClick: () => setBulk('move') },
          { label: 'Delete links', icon: <IconTrash />, onClick: () => setBulk('delete'), danger: true },
        ]} />
      ) : (
        <button className="fab" type="button" aria-label="Add a link" onClick={onAdd}>+</button>
      )}

      {menu && <GroupActions group={group} toast={toast} onClose={() => setMenu(false)} onDeleted={() => nav('/stash', { replace: true })} />}
      {active && <LinkActions link={active} toast={toast} onClose={() => setActive(null)}
        onSelectMany={() => setSelected(new Set([active.id]))} />}
      {bulk === 'move' && (
        <MovePicker fromGroupId={group.id} onClose={() => setBulk(null)}
          onPick={(gid, name) => { picked.forEach((l) => updateLink(l.id, { groupId: gid })); done(`Moved ${plural(picked.length)} to ${name}`) }} />
      )}
      {bulk === 'delete' && (
        <Sheet title={`Delete ${plural(picked.length)}?`} onClose={() => setBulk(null)}>
          <p className="muted">This can't be undone.</p>
          <button className="btn btn-danger btn-full" onClick={() => { picked.forEach((l) => deleteLink(l.id)); done(`Deleted ${plural(picked.length)}`) }}>Delete</button>
          <button className="btn btn-ghost btn-full" onClick={() => setBulk(null)}>Cancel</button>
        </Sheet>
      )}
    </div>
  )
}

// One group: its saved links as cards. Tap a card to open the link.
// Press and hold a card (or tap ⋯) to open, copy, move or delete it.
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStash, type LinkItem } from '../lib/store'
import { openLink } from '../lib/links'
import { useLongPress } from '../hooks/useLongPress'
import Thumb from '../components/Thumb'
import GroupActions from '../components/GroupActions'
import LinkActions from '../components/LinkActions'
import { IconBack, IconMore } from '../components/icons'

function LinkCard({ link, onOptions }: { link: LinkItem; onOptions: () => void }) {
  const hold = useLongPress(onOptions)
  return (
    <article className="link-card" {...hold}>
      <button className="link-open" onClick={() => openLink(link.url)}>
        <Thumb image={link.image} site={link.site} className="link-thumb" />
        <span className="link-title">{link.title || link.site}</span>
      </button>
      <div className="link-foot">
        <span className="muted small">{link.site}</span>
        <button className="icon-btn icon-sm" aria-label="Link options" onClick={onOptions}><IconMore width={18} height={18} /></button>
      </div>
    </article>
  )
}

export default function GroupScreen({ onAdd, toast }: { onAdd: () => void; toast: (msg: string) => void }) {
  const { id } = useParams()
  const nav = useNavigate()
  const { groups, links } = useStash()
  const group = groups.find((g) => g.id === id)
  const items = links.filter((l) => l.groupId === id)
  const [menu, setMenu] = useState(false)
  const [active, setActive] = useState<LinkItem | null>(null)

  if (!group) {
    return (
      <div className="screen">
        <header className="topbar"><button className="icon-btn back-btn" onClick={() => nav('/')} aria-label="Back"><IconBack /></button></header>
        <p className="muted">This group doesn't exist anymore.</p>
      </div>
    )
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button className="icon-btn back-btn" onClick={() => nav(-1)} aria-label="Back"><IconBack /></button>
        <button className="icon-btn" onClick={() => setMenu(true)} aria-label="Group options"><IconMore /></button>
      </header>

      <div className="screen-head">
        <h1>{group.name}</h1>
        <p className="muted">{items.length === 1 ? '1 link' : `${items.length} links`}</p>
      </div>

      {items.length === 0 ? (
        <div className="hint">Nothing here yet. Share a link to studiOne and pick this group.</div>
      ) : (
        <div className="link-grid">
          {items.map((l) => <LinkCard key={l.id} link={l} onOptions={() => setActive(l)} />)}
        </div>
      )}

      <button className="fab" type="button" aria-label="Add a link" onClick={onAdd}>+</button>

      {menu && <GroupActions group={group} toast={toast} onClose={() => setMenu(false)} onDeleted={() => nav('/', { replace: true })} />}
      {active && <LinkActions link={active} toast={toast} onClose={() => setActive(null)} />}
    </div>
  )
}

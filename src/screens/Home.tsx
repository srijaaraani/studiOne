// The home screen: all your Stash groups.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStash } from '../lib/store'
import Thumb from '../components/Thumb'
import NameSheet from '../components/NameSheet'

export default function Home({ onAdd }: { onAdd: () => void }) {
  const { groups, links, ready, addGroup } = useStash()
  const [naming, setNaming] = useState(false)

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">studiOne</span>
      </header>

      <div className="screen-head">
        <h1>Stash</h1>
        <p className="muted">{links.length === 1 ? '1 saved link' : `${links.length} saved links`}</p>
      </div>

      {ready && links.length === 0 && (
        <div className="hint">
          Share any link to <b>studiOne</b> from your browser, Instagram or YouTube, and it lands here.
        </div>
      )}

      <div className="group-grid">
        {groups.map((g) => {
          const inGroup = links.filter((l) => l.groupId === g.id)
          const covers = inGroup.slice(0, 4)
          return (
            <Link key={g.id} to={`/g/${g.id}`} className="group-card">
              <div className={`mosaic mosaic-${Math.max(covers.length, 1)}`}>
                {covers.length === 0 ? <div className="mosaic-empty" /> : covers.map((l) => <Thumb key={l.id} image={l.image} site={l.site} />)}
              </div>
              <p className="group-name">{g.name}</p>
              <p className="muted small">{inGroup.length} {inGroup.length === 1 ? 'link' : 'links'}</p>
            </Link>
          )
        })}
        <button className="group-card group-new" type="button" onClick={() => setNaming(true)}>
          <span className="plus-circle">+</span>
          New group
        </button>
      </div>

      <button className="fab" type="button" aria-label="Add a link" onClick={onAdd}>+</button>

      {naming && (
        <NameSheet title="New group" action="Create" onClose={() => setNaming(false)}
          onSave={(name) => { addGroup(name); setNaming(false) }} />
      )}
    </div>
  )
}

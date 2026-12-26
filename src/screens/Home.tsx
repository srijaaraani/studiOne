// The home screen: all your Stash groups.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStash, type Group, type LinkItem } from '../lib/store'
import { useLongPress } from '../hooks/useLongPress'
import GroupActions from '../components/GroupActions'
import Thumb from '../components/Thumb'
import NameSheet from '../components/NameSheet'
import { syncEnabled } from '../lib/config'
import { ago } from '../lib/time'

function GroupCard({ group, count, covers, onOptions }: { group: Group; count: number; covers: LinkItem[]; onOptions: () => void }) {
  const hold = useLongPress(onOptions)
  return (
    <Link to={`/g/${group.id}`} className="group-card" {...hold} draggable={false}>
      <div className={`mosaic mosaic-${Math.max(covers.length, 1)}`}>
        {covers.length === 0 ? <div className="mosaic-empty" /> : covers.map((l) => <Thumb key={l.id} image={l.image} site={l.site} />)}
      </div>
      <p className="group-name">{group.name}</p>
      <p className="muted small">{count} {count === 1 ? 'link' : 'links'}</p>
    </Link>
  )
}

export default function Home({ onAdd, onAccount, toast }: { onAdd: () => void; onAccount: () => void; toast: (m: string) => void }) {
  const { groups, links, ready, addGroup, session, syncState, lastSynced } = useStash()
  const [naming, setNaming] = useState(false)
  const [options, setOptions] = useState<Group | null>(null)

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">studiOne</span>
        {syncEnabled && (
          <button className={`account-btn ${session ? '' : 'account-btn-out'}`} onClick={onAccount} aria-label={session ? 'Your account' : 'Sign in'}>
            {session ? (
              <>
                <span className={`sync-dot sync-${syncState}`} />
                {(session.user.email ?? '?').charAt(0).toUpperCase()}
              </>
            ) : 'Sign in'}
          </button>
        )}
      </header>

      <div className="screen-head">
        <h1>Stash</h1>
        <p className="muted">{links.length === 1 ? '1 saved link' : `${links.length} saved links`}</p>
      </div>

      {syncEnabled && ready && session && (
        <button className="hint hint-btn hint-status" onClick={onAccount}>
          <span className={`status-dot sync-${syncState}`} />
          {syncState === 'syncing' ? 'Backing up your links…'
            : syncState === 'error' ? "Couldn't back up just now. It keeps trying on its own."
            : <>All {links.length} {links.length === 1 ? 'link' : 'links'} backed up and synced <span className="muted">· {ago(lastSynced)}</span></>}
        </button>
      )}

      {syncEnabled && ready && !session && links.length > 0 && (
        <button className="hint hint-btn" onClick={onAccount}>
          Your links are only on this phone. <b>Sign in to back them up.</b>
        </button>
      )}

      {ready && links.length === 0 && (
        <div className="hint">
          Share any link to <b>studiOne</b> from your browser, Instagram or YouTube, and it lands here.
        </div>
      )}

      <div className="group-grid">
        {groups.map((g) => {
          const inGroup = links.filter((l) => l.groupId === g.id)
          return <GroupCard key={g.id} group={g} count={inGroup.length} covers={inGroup.slice(0, 4)} onOptions={() => setOptions(g)} />
        })}
        <button className="group-card group-new" type="button" onClick={() => setNaming(true)}>
          <span className="plus-circle">+</span>
          New group
        </button>
      </div>

      <button className="fab" type="button" aria-label="Add a link" onClick={onAdd}>+</button>

      {options && <GroupActions group={options} toast={toast} onClose={() => setOptions(null)} />}

      {naming && (
        <NameSheet title="New group" action="Create" onClose={() => setNaming(false)}
          onSave={(name) => { addGroup(name); setNaming(false) }} />
      )}
    </div>
  )
}

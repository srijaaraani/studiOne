// Stash: all your groups of saved links.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStash, type Group, type LinkItem } from '../lib/store'
import { useLongPress } from '../hooks/useLongPress'
import GroupActions from '../components/GroupActions'
import SelectBar from '../components/SelectBar'
import Sheet from '../components/Sheet'
import { IconCheck, IconTrash } from '../components/icons'
import Thumb from '../components/Thumb'
import NameSheet from '../components/NameSheet'
import { syncEnabled } from '../lib/config'
import { ago } from '../lib/time'

function GroupCard({ group, count, covers, selecting, selected, onOptions, onToggle }: {
  group: Group; count: number; covers: LinkItem[]; selecting: boolean; selected: boolean; onOptions: () => void; onToggle: () => void
}) {
  const hold = useLongPress(selecting ? onToggle : onOptions)
  return (
    <Link to={`/g/${group.id}`} className={`group-card ${selected ? 'is-selected' : ''}`} {...hold} draggable={false}
      onClick={(e) => { if (selecting) { e.preventDefault(); onToggle() } }}>
      {selecting && <span className={`check ${selected ? 'check-on' : ''}`}>{selected && <IconCheck width={14} height={14} />}</span>}
      {group.cover ? (
        <div className="mosaic mosaic-1"><img className="thumb" src={group.cover} alt="" /></div>
      ) : (
        <div className={`mosaic mosaic-${Math.max(covers.length, 1)}`}>
          {covers.length === 0 ? <div className="mosaic-empty" /> : covers.map((l) => <Thumb key={l.id + (l.cover ? 'c' : '')} image={l.cover || l.image} site={l.site} />)}
        </div>
      )}
      <p className="group-name">{group.name}</p>
      <p className="muted small">{count} {count === 1 ? 'link' : 'links'}</p>
    </Link>
  )
}

export default function Home({ onAdd, onAccount, toast }: { onAdd: () => void; onAccount: () => void; toast: (m: string) => void }) {
  const { groups, links, ready, addGroup, deleteGroup, session, syncState, lastSynced } = useStash()
  const [naming, setNaming] = useState(false)
  const [options, setOptions] = useState<Group | null>(null)
  const [selected, setSelected] = useState<Set<string> | null>(null)
  const [confirmBulk, setConfirmBulk] = useState(false)
  const selecting = selected !== null
  const toggle = (gid: string) => setSelected((s) => {
    const n = new Set(s ?? [])
    if (n.has(gid)) n.delete(gid)
    else n.add(gid)
    return n
  })
  const picked = groups.filter((g) => selected?.has(g.id))
  const pickedLinks = links.filter((l) => selected?.has(l.groupId)).length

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
          return <GroupCard key={g.id} group={g} count={inGroup.length} covers={inGroup.slice(0, 4)}
            selecting={selecting} selected={!!selected?.has(g.id)} onOptions={() => setOptions(g)} onToggle={() => toggle(g.id)} />
        })}
        {!selecting && (
          <button className="group-card group-new" type="button" onClick={() => setNaming(true)}>
            <span className="plus-circle">+</span>
            New group
          </button>
        )}
      </div>

      {selecting ? (
        <SelectBar count={picked.length} onCancel={() => setSelected(null)} actions={[
          { label: 'Delete groups', icon: <IconTrash />, onClick: () => setConfirmBulk(true), danger: true },
        ]} />
      ) : (
        <button className="fab fab-nav" type="button" aria-label="Add a link" onClick={onAdd}>+</button>
      )}

      {confirmBulk && (
        <Sheet title={`Delete ${picked.length === 1 ? '1 group' : `${picked.length} groups`}?`} onClose={() => setConfirmBulk(false)}>
          <p className="muted">{pickedLinks ? `Their ${pickedLinks} saved ${pickedLinks === 1 ? 'link goes' : 'links go'} too. This can't be undone.` : "They're empty, so nothing else is lost."}</p>
          <button className="btn btn-danger btn-full" onClick={() => {
            picked.forEach((g) => deleteGroup(g.id))
            toast(picked.length === 1 ? 'Group deleted' : `${picked.length} groups deleted`)
            setConfirmBulk(false); setSelected(null)
          }}>Delete</button>
          <button className="btn btn-ghost btn-full" onClick={() => setConfirmBulk(false)}>Cancel</button>
        </Sheet>
      )}

      {options && <GroupActions group={options} toast={toast} onClose={() => setOptions(null)}
        onSelectMany={() => setSelected(new Set([options.id]))} />}

      {naming && (
        <NameSheet title="New group" action="Create" onClose={() => setNaming(false)}
          onSave={(name) => { addGroup(name); setNaming(false) }} />
      )}
    </div>
  )
}

// Options for a group. Tap the name to rename it, tap the picture to choose
// your own, or use the icons: delete, select. Opens from press-and-hold on a
// group card, or the ⋯ button inside a group.
import { useState } from 'react'
import Sheet from './Sheet'
import ActionRow from './ActionRow'
import EditableTitle from './EditableTitle'
import TapThumb from './TapThumb'
import { IconSelect, IconTrash } from './icons'
import { useStash, type Group } from '../lib/store'
import { GROUP_RATIO } from '../lib/cover'

export default function GroupActions({ group, onClose, onDeleted, onSelectMany, toast }: {
  group: Group; onClose: () => void; onDeleted?: () => void; onSelectMany?: () => void; toast: (m: string) => void
}) {
  const { groups, links, renameGroup, deleteGroup, setCover } = useStash()
  const [confirming, setConfirming] = useState(false)
  const live = groups.find((g) => g.id === group.id) ?? group
  const mine = links.filter((l) => l.groupId === live.id)
  const count = mine.length
  const first = mine.find((l) => l.cover || l.image)

  if (confirming) {
    return (
      <Sheet title={`Delete ${live.name}?`} onClose={onClose}>
        <p className="muted">{count ? `Its ${count} saved ${count === 1 ? 'link goes' : 'links go'} too. This can't be undone.` : "It's empty, so nothing else is lost."}</p>
        <button className="btn btn-danger btn-full" onClick={() => { deleteGroup(live.id); toast('Group deleted'); onClose(); onDeleted?.() }}>Delete</button>
        <button className="btn btn-ghost btn-full" onClick={onClose}>Cancel</button>
      </Sheet>
    )
  }
  return (
    <Sheet onClose={onClose}>
      <EditableTitle value={live.name} maxLength={40} label="Group name" onSave={(n) => { renameGroup(live.id, n); toast('Group renamed') }} />
      <div className="action-preview">
        <TapThumb image={live.cover || first?.cover || first?.image} site={live.name} ratio={GROUP_RATIO}
          onPicked={(c) => { setCover('group', live.id, c); toast('Picture changed') }} onError={toast} />
        <div className="action-meta">
          <p className="muted small">{count === 1 ? '1 link' : `${count} links`}</p>
          {live.cover && (
            <button type="button" className="text-btn small" onClick={() => { setCover('group', live.id, undefined); toast('Back to the link pictures') }}>
              Use link pictures
            </button>
          )}
        </div>
      </div>
      <ActionRow actions={[
        { label: 'Delete group', icon: <IconTrash />, onClick: () => setConfirming(true), danger: true },
        ...(onSelectMany ? [{ label: 'Select multiple', icon: <IconSelect />, onClick: () => { onClose(); onSelectMany() } }] : []),
      ]} />
    </Sheet>
  )
}

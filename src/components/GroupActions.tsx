// Options for a group: rename, cover picture, delete. Opens from press-and-hold on a
// group card, or the ⋯ button inside a group.
import { useState } from 'react'
import Sheet from './Sheet'
import NameSheet from './NameSheet'
import ActionRow from './ActionRow'
import CoverSheet from './CoverSheet'
import { GROUP_RATIO } from '../lib/cover'
import { IconEdit, IconImage, IconSelect, IconTrash } from './icons'
import { useStash, type Group } from '../lib/store'

export default function GroupActions({ group, onClose, onDeleted, onSelectMany, toast }: {
  group: Group; onClose: () => void; onDeleted?: () => void; onSelectMany?: () => void; toast: (m: string) => void
}) {
  const { links, renameGroup, deleteGroup, setCover } = useStash()
  const [step, setStep] = useState<'menu' | 'rename' | 'delete' | 'cover'>('menu')
  const count = links.filter((l) => l.groupId === group.id).length

  if (step === 'rename') {
    return <NameSheet title="Rename group" initial={group.name} action="Save" onClose={onClose}
      onSave={(name) => { renameGroup(group.id, name); toast('Group renamed'); onClose() }} />
  }
  if (step === 'cover') {
    return <CoverSheet title="Group picture" ratio={GROUP_RATIO} current={group.cover} custom={!!group.cover} onClose={onClose}
      note="Any picture works. The middle of it is used, cropped to the group card's square."
      onSave={(c) => { setCover('group', group.id, c); toast('Picture added') }}
      onRemove={() => { setCover('group', group.id, undefined); toast('Back to the link pictures') }} />
  }
  if (step === 'delete') {
    return (
      <Sheet title={`Delete ${group.name}?`} onClose={onClose}>
        <p className="muted">{count ? `Its ${count} saved ${count === 1 ? 'link goes' : 'links go'} too. This can't be undone.` : "It's empty, so nothing else is lost."}</p>
        <button className="btn btn-danger btn-full" onClick={() => { deleteGroup(group.id); toast('Group deleted'); onClose(); onDeleted?.() }}>Delete</button>
        <button className="btn btn-ghost btn-full" onClick={onClose}>Cancel</button>
      </Sheet>
    )
  }
  return (
    <Sheet title={group.name} onClose={onClose}>
      <p className="muted small">{count === 1 ? '1 link' : `${count} links`}</p>
      <ActionRow actions={[
        { label: 'Rename group', icon: <IconEdit />, onClick: () => setStep('rename') },
        { label: group.cover ? 'Change picture' : 'Add picture', icon: <IconImage />, onClick: () => setStep('cover') },
        { label: 'Delete group', icon: <IconTrash />, onClick: () => setStep('delete'), danger: true },
        ...(onSelectMany ? [{ label: 'Select multiple', icon: <IconSelect />, onClick: () => { onClose(); onSelectMany() } }] : []),
      ]} />
    </Sheet>
  )
}

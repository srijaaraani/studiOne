// Options for a saved link: open, copy, move to another group, delete.
// Opens from press-and-hold on a link card, or its ⋯ button.
import { useState } from 'react'
import Sheet from './Sheet'
import MovePicker from './MovePicker'
import ActionRow from './ActionRow'
import Thumb from './Thumb'
import { IconCopy, IconMove, IconOpen, IconSelect, IconTrash } from './icons'
import { useStash, type LinkItem } from '../lib/store'
import { cleanTitle, openLink } from '../lib/links'

export default function LinkActions({ link, onClose, onSelectMany, toast }: {
  link: LinkItem; onClose: () => void; onSelectMany?: () => void; toast: (m: string) => void
}) {
  const { updateLink, deleteLink } = useStash()
  const [moving, setMoving] = useState(false)

  if (moving) {
    return <MovePicker fromGroupId={link.groupId} onClose={onClose}
      onPick={(groupId, name) => { updateLink(link.id, { groupId }); toast(`Moved to ${name}`); onClose() }} />
  }
  return (
    <Sheet title={cleanTitle(link.title) || link.site} onClose={onClose}>
      <div className="action-preview">
        <Thumb image={link.image} site={link.site} className="action-thumb" />
        <p className="muted small">{link.site}</p>
      </div>
      <ActionRow actions={[
        { label: 'Open link', icon: <IconOpen />, onClick: () => { openLink(link.url); onClose() } },
        { label: 'Copy link', icon: <IconCopy />, onClick: () => {
          navigator.clipboard?.writeText(link.url).then(() => toast('Link copied')).catch(() => toast("Couldn't copy"))
          onClose()
        } },
        { label: 'Move to another group', icon: <IconMove />, onClick: () => setMoving(true) },
        { label: 'Delete link', icon: <IconTrash />, onClick: () => { deleteLink(link.id); toast('Link deleted'); onClose() }, danger: true },
        ...(onSelectMany ? [{ label: 'Select multiple', icon: <IconSelect />, onClick: () => { onClose(); onSelectMany() } }] : []),
      ]} />
    </Sheet>
  )
}

// Options for a saved link. Tap the title to rename it, tap the picture to
// choose your own, or use the icons: open, copy, move, delete, select.
// Opens from press-and-hold on a link card, or its ⋯ button.
import { useState } from 'react'
import Sheet from './Sheet'
import MovePicker from './MovePicker'
import ActionRow from './ActionRow'
import EditableTitle from './EditableTitle'
import TapThumb from './TapThumb'
import { IconCopy, IconMove, IconOpen, IconSelect, IconTrash } from './icons'
import { useStash, type LinkItem } from '../lib/store'
import { cleanTitle, openLink } from '../lib/links'
import { LINK_RATIO } from '../lib/cover'

export default function LinkActions({ link, onClose, onSelectMany, toast }: {
  link: LinkItem; onClose: () => void; onSelectMany?: () => void; toast: (m: string) => void
}) {
  const { links, updateLink, deleteLink, setCover } = useStash()
  const [moving, setMoving] = useState(false)
  // Show the latest version, so a new name or picture appears right away
  const live = links.find((l) => l.id === link.id) ?? link
  const name = cleanTitle(live.title) || live.site

  if (moving) {
    return <MovePicker fromGroupId={live.groupId} onClose={onClose}
      onPick={(groupId, g) => { updateLink(live.id, { groupId }); toast(`Moved to ${g}`); onClose() }} />
  }
  return (
    <Sheet onClose={onClose}>
      <EditableTitle value={name} label="Link name" onSave={(t) => { updateLink(live.id, { title: t }); toast('Link renamed') }} />
      <div className="action-preview">
        <TapThumb image={live.cover || live.image} site={live.site} ratio={LINK_RATIO} className="tap-thumb-wide"
          onPicked={(c) => { setCover('link', live.id, c); toast('Picture changed') }} onError={toast} />
        <div className="action-meta">
          <p className="muted small">{live.site}</p>
          {live.cover && (
            <button type="button" className="text-btn small" onClick={() => { setCover('link', live.id, undefined); toast('Back to the original picture') }}>
              Use original picture
            </button>
          )}
        </div>
      </div>
      <ActionRow actions={[
        { label: 'Open link', icon: <IconOpen />, onClick: () => { openLink(live.url); onClose() } },
        { label: 'Copy link', icon: <IconCopy />, onClick: () => {
          navigator.clipboard?.writeText(live.url).then(() => toast('Link copied')).catch(() => toast("Couldn't copy"))
          onClose()
        } },
        { label: 'Move to another group', icon: <IconMove />, onClick: () => setMoving(true) },
        { label: 'Delete link', icon: <IconTrash />, onClick: () => { deleteLink(live.id); toast('Link deleted'); onClose() }, danger: true },
        ...(onSelectMany ? [{ label: 'Select multiple', icon: <IconSelect />, onClick: () => { onClose(); onSelectMany() } }] : []),
      ]} />
    </Sheet>
  )
}

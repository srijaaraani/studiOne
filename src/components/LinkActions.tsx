// Options for a saved link: open, copy, rename, cover picture, move, delete.
// Opens from press-and-hold on a link card, or its ⋯ button.
import { useState } from 'react'
import Sheet from './Sheet'
import MovePicker from './MovePicker'
import ActionRow from './ActionRow'
import Thumb from './Thumb'
import NameSheet from './NameSheet'
import CoverSheet from './CoverSheet'
import { LINK_RATIO } from '../lib/cover'
import { IconCopy, IconEdit, IconImage, IconMove, IconOpen, IconSelect, IconTrash } from './icons'
import { useStash, type LinkItem } from '../lib/store'
import { cleanTitle, openLink } from '../lib/links'

export default function LinkActions({ link, onClose, onSelectMany, toast }: {
  link: LinkItem; onClose: () => void; onSelectMany?: () => void; toast: (m: string) => void
}) {
  const { updateLink, deleteLink, setCover } = useStash()
  const [step, setStep] = useState<'menu' | 'move' | 'rename' | 'cover'>('menu')
  const name = cleanTitle(link.title) || link.site

  if (step === 'rename') {
    return <NameSheet title="Rename link" initial={name} action="Save" placeholder="Link name" maxLength={120} onClose={onClose}
      onSave={(t) => { updateLink(link.id, { title: t.trim() }); toast('Link renamed'); onClose() }} />
  }
  if (step === 'cover') {
    return <CoverSheet title="Link picture" ratio={LINK_RATIO} current={link.cover || link.image} custom={!!link.cover} onClose={onClose}
      onSave={(c) => { setCover('link', link.id, c); toast('Picture added') }}
      onRemove={() => { setCover('link', link.id, undefined); toast('Back to the automatic picture') }} />
  }
  if (step === 'move') {
    return <MovePicker fromGroupId={link.groupId} onClose={onClose}
      onPick={(groupId, name) => { updateLink(link.id, { groupId }); toast(`Moved to ${name}`); onClose() }} />
  }
  return (
    <Sheet title={name} onClose={onClose}>
      <div className="action-preview">
        <Thumb key={link.cover || link.image} image={link.cover || link.image} site={link.site} className="action-thumb" />
        <p className="muted small">{link.site}</p>
      </div>
      <ActionRow actions={[
        { label: 'Open link', icon: <IconOpen />, onClick: () => { openLink(link.url); onClose() } },
        { label: 'Copy link', icon: <IconCopy />, onClick: () => {
          navigator.clipboard?.writeText(link.url).then(() => toast('Link copied')).catch(() => toast("Couldn't copy"))
          onClose()
        } },
        { label: 'Rename link', icon: <IconEdit />, onClick: () => setStep('rename') },
        { label: link.cover ? 'Change picture' : 'Add picture', icon: <IconImage />, onClick: () => setStep('cover') },
        { label: 'Move to another group', icon: <IconMove />, onClick: () => setStep('move') },
        { label: 'Delete link', icon: <IconTrash />, onClick: () => { deleteLink(link.id); toast('Link deleted'); onClose() }, danger: true },
        ...(onSelectMany ? [{ label: 'Select multiple', icon: <IconSelect />, onClick: () => { onClose(); onSelectMany() } }] : []),
      ]} />
    </Sheet>
  )
}

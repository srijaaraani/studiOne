// Options for a saved link: open, copy, move to another group, delete.
// Opens from press-and-hold on a link card, or its ⋯ button.
import { useState } from 'react'
import Sheet from './Sheet'
import NameSheet from './NameSheet'
import ActionRow from './ActionRow'
import Thumb from './Thumb'
import { IconCopy, IconMove, IconOpen, IconPlus, IconTrash } from './icons'
import { useStash, type LinkItem } from '../lib/store'
import { openLink } from '../lib/links'

export default function LinkActions({ link, onClose, toast }: { link: LinkItem; onClose: () => void; toast: (m: string) => void }) {
  const { groups, addGroup, updateLink, deleteLink } = useStash()
  const [step, setStep] = useState<'menu' | 'move' | 'new'>('menu')
  const others = groups.filter((g) => g.id !== link.groupId)

  const move = (groupId: string, name: string) => { updateLink(link.id, { groupId }); toast(`Moved to ${name}`); onClose() }

  if (step === 'new') {
    return <NameSheet title="New group" action="Create and move" onClose={onClose}
      onSave={(name) => move(addGroup(name), name.trim())} />
  }
  if (step === 'move') {
    return (
      <Sheet title="Move to" onClose={onClose}>
        {others.length === 0 && <p className="muted small">There's no other group yet. Make one and the link moves there.</p>}
        {others.map((g) => (
          <button key={g.id} className="list-btn" onClick={() => move(g.id, g.name)}>{g.name}</button>
        ))}
        <button className="list-btn list-btn-new" onClick={() => setStep('new')}>
          <IconPlus width={18} height={18} /> New group
        </button>
      </Sheet>
    )
  }
  return (
    <Sheet title={link.title || link.site} onClose={onClose}>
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
        { label: 'Move to another group', icon: <IconMove />, onClick: () => setStep('move') },
        { label: 'Delete link', icon: <IconTrash />, onClick: () => { deleteLink(link.id); toast('Link deleted'); onClose() }, danger: true },
      ]} />
    </Sheet>
  )
}

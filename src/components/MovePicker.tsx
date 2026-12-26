// Choose a group to move links into, or make a new one right here.
import { useState } from 'react'
import Sheet from './Sheet'
import NameSheet from './NameSheet'
import { IconPlus } from './icons'
import { useStash } from '../lib/store'

export default function MovePicker({ fromGroupId, onPick, onClose }: {
  fromGroupId: string; onPick: (groupId: string, name: string) => void; onClose: () => void
}) {
  const { groups, addGroup } = useStash()
  const [naming, setNaming] = useState(false)
  const others = groups.filter((g) => g.id !== fromGroupId)

  if (naming) {
    return <NameSheet title="New group" action="Create and move" onClose={onClose}
      onSave={(name) => onPick(addGroup(name), name.trim())} />
  }
  return (
    <Sheet title="Move to" onClose={onClose}>
      {others.length === 0 && <p className="muted small">There's no other group yet. Make one and the links move there.</p>}
      {others.map((g) => (
        <button key={g.id} className="list-btn" onClick={() => onPick(g.id, g.name)}>{g.name}</button>
      ))}
      <button className="list-btn list-btn-new" onClick={() => setNaming(true)}>
        <IconPlus width={18} height={18} /> New group
      </button>
    </Sheet>
  )
}

// A small sheet with one text box, for naming or renaming a group or link.
import { useState } from 'react'
import Sheet from './Sheet'

export default function NameSheet({
  title, initial = '', action, onSave, onClose, placeholder = 'Group name', maxLength = 40,
}: { title: string; initial?: string; action: string; onSave: (name: string) => void; onClose: () => void; placeholder?: string; maxLength?: number }) {
  const [name, setName] = useState(initial)
  const ok = name.trim().length > 0
  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onSave(name) }}>
        <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} maxLength={maxLength} />
        <button className="btn btn-primary btn-full" disabled={!ok}>{action}</button>
      </form>
    </Sheet>
  )
}

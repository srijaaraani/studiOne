// A title you can tap to edit right where it is. While editing, a small
// pencil shows next to it; Enter or tapping elsewhere saves, Esc cancels.
import { useEffect, useRef, useState } from 'react'
import { IconEdit } from './icons'

export default function EditableTitle({ value, onSave, maxLength = 120, label = 'Name' }: {
  value: string; onSave: (v: string) => void; maxLength?: number; label?: string
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const box = useRef<HTMLTextAreaElement>(null)

  // Grow the box to fit the text, so long titles stay readable
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 'px'
  }, [draft, editing])

  useEffect(() => {
    if (editing && box.current) {
      const el = box.current
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }
  }, [editing])

  const finish = (save: boolean) => {
    const v = draft.replace(/\s+/g, ' ').trim()
    if (save && v && v !== value) onSave(v)
    else setDraft(value)
    setEditing(false)
  }

  if (!editing) {
    return (
      <h2 className="sheet-title editable-title" onClick={() => { setDraft(value); setEditing(true) }}>
        {value}
      </h2>
    )
  }
  return (
    <div className="title-edit">
      <textarea
        ref={box} className="sheet-title title-input" rows={1} value={draft} maxLength={maxLength} aria-label={label}
        onChange={(e) => setDraft(e.target.value.replace(/\n/g, ' '))}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); finish(true) }
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false) }
        }}
      />
      <span className="edit-badge" aria-hidden="true"><IconEdit width={16} height={16} /></span>
    </div>
  )
}

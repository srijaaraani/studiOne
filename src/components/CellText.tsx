// Text inside a Mandala box that you edit right where it is.
// Tap to type; tapping elsewhere or Enter saves.
import { useEffect, useRef, useState } from 'react'

export default function CellText({ value, onSave, placeholder, className = '', maxLength = 80 }: {
  value: string; onSave: (v: string) => void; placeholder: string; className?: string; maxLength?: number
}) {
  const [draft, setDraft] = useState(value)
  const box = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { setDraft(value) }, [value])
  // Grow to fit, so the text sits in the middle of the box
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = el.scrollHeight + 'px'
  }, [draft])
  const save = () => { const v = draft.replace(/\s+/g, ' ').trim(); if (v !== value) onSave(v); else setDraft(value) }
  return (
    <textarea ref={box} rows={1} className={`cell-text ${className}`} value={draft} placeholder={placeholder} maxLength={maxLength}
      aria-label={placeholder} onChange={(e) => setDraft(e.target.value)} onBlur={save}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLTextAreaElement).blur() } if (e.key === 'Escape') { setDraft(value); (e.target as HTMLTextAreaElement).blur() } }} />
  )
}

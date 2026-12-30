// A panel that slides up from the bottom of the screen, like on most phone apps.
import { useEffect, type ReactNode } from 'react'

export default function Sheet({ title, onClose, children, corner }: { title?: string; onClose: () => void; children: ReactNode; corner?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        {title && (corner
          ? <div className="sheet-head"><h2 className="sheet-title">{title}</h2>{corner}</div>
          : <h2 className="sheet-title">{title}</h2>)}
        {children}
      </div>
    </div>
  )
}

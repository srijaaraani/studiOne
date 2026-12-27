// Choose your own cover picture for a group or link, or go back to the
// automatic one.
import { useState } from 'react'
import Sheet from './Sheet'
import { cropToCover, pickImage } from '../lib/cover'

export default function CoverSheet({ title, ratio, current, custom, note, onSave, onRemove, onClose }: {
  title: string
  ratio: number
  current?: string          // what the card shows now
  custom: boolean           // whether that's a picture you chose
  note?: string
  onSave: (cover: string) => void
  onRemove: () => void
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [shown, setShown] = useState(current)

  const choose = async () => {
    setError('')
    const file = await pickImage()
    if (!file) return
    setBusy(true)
    try {
      const cover = await cropToCover(file, ratio)
      setShown(cover)
      onSave(cover)
    } catch (e) {
      setError(e instanceof Error ? e.message : "That image couldn't be opened")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <div className="cover-preview" style={{ aspectRatio: String(ratio), width: ratio < 1.2 ? '60%' : '100%', marginInline: 'auto' }}>
        {shown ? <img src={shown} alt="" /> : <span className="muted small">No picture yet</span>}
      </div>
      <p className="muted small cover-note">{note ?? 'Any picture works. The middle of it is used, cropped to this shape.'}</p>
      {error && <p className="small error-text">{error}</p>}
      <button className="btn btn-primary btn-full" onClick={choose} disabled={busy}>
        {busy ? 'Getting it ready…' : custom || shown !== current ? 'Choose another picture' : 'Choose from gallery'}
      </button>
      {(custom || shown !== current) && (
        <button className="btn btn-ghost btn-full" onClick={() => { onRemove(); onClose() }}>Remove my picture</button>
      )}
      {shown !== current && <button className="btn btn-ghost btn-full" onClick={onClose}>Done</button>}
    </Sheet>
  )
}

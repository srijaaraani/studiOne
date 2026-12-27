// A thumbnail you can tap to choose your own picture from the gallery.
// While it's picking and cropping, a small picture icon shows on it.
import { useState } from 'react'
import Thumb from './Thumb'
import { IconImage } from './icons'
import { cropToCover, pickImage } from '../lib/cover'

export default function TapThumb({ image, site, ratio, className = '', onPicked, onError }: {
  image?: string; site: string; ratio: number; className?: string
  onPicked: (cover: string) => void; onError: (message: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const choose = async () => {
    if (busy) return
    setBusy(true)
    try {
      const file = await pickImage()
      if (!file) return
      onPicked(await cropToCover(file, ratio))
    } catch (e) {
      onError(e instanceof Error ? e.message : "That picture couldn't be opened")
    } finally {
      setBusy(false)
    }
  }
  return (
    <button type="button" className={`tap-thumb ${busy ? 'is-busy' : ''} ${className}`} onClick={choose} aria-label="Change picture">
      <Thumb key={image} image={image} site={site} className="tap-thumb-img" />
      {busy && <span className="thumb-badge" aria-hidden="true"><IconImage width={20} height={20} /></span>}
    </button>
  )
}

// A link's picture. If there's no thumbnail (or it fails to load),
// it shows a soft tile with the site's first letter instead.
import { useState } from 'react'

const tints = ['tint-a', 'tint-b', 'tint-c']

export default function Thumb({ image, site, className = '' }: { image?: string; site: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (image && !broken) {
    return <img className={`thumb ${className}`} src={image} alt="" loading="lazy" onError={() => setBroken(true)} />
  }
  const tint = tints[site.length % tints.length]
  return (
    <div className={`thumb thumb-empty ${tint} ${className}`} aria-hidden="true">
      {site.charAt(0).toUpperCase()}
    </div>
  )
}

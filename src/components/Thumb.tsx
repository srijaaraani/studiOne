// A link's picture. If there's no thumbnail (or it fails to load),
// it shows a soft tile with the site's first letter instead.
import { useState } from 'react'

const tints = ['tint-a', 'tint-b', 'tint-c']

// YouTube's "hqdefault" picture has black bars baked in, so use its
// wide 16:9 version, and a smaller wide one if that doesn't exist.
const wide = (url?: string) => url?.replace(/\/hqdefault\.jpg$/, '/hq720.jpg')

export default function Thumb({ image, site, className = '' }: { image?: string; site: string; className?: string }) {
  const [src, setSrc] = useState(wide(image))
  const [broken, setBroken] = useState(false)
  const onError = () => {
    if (src?.endsWith('/hq720.jpg')) setSrc(src.replace('/hq720.jpg', '/mqdefault.jpg'))
    else setBroken(true)
  }
  if (src && !broken) {
    return <img className={`thumb ${className}`} src={src} alt="" loading="lazy" onError={onError} />
  }
  const tint = tints[site.length % tints.length]
  return (
    <div className={`thumb thumb-empty ${tint} ${className}`} aria-hidden="true">
      {site.charAt(0).toUpperCase()}
    </div>
  )
}

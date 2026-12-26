// A link's picture. If there's no thumbnail (or it fails to load),
// it shows a soft tile with the site's first letter instead.
import { useState } from 'react'

const tints = ['tint-a', 'tint-b', 'tint-c']

// YouTube's "hqdefault" picture has black bars baked in, so use its
// wide 16:9 version, and a smaller wide one if that doesn't exist.
const wide = (url?: string) => url?.replace(/\/hqdefault\.jpg$/, '/hq720.jpg')

// whole: show the entire picture in its own shape, never cropped. Any
// space left around it is filled with a soft blurred copy of the same
// picture, so there are no black bars.
export default function Thumb({ image, site, className = '', whole = false }: { image?: string; site: string; className?: string; whole?: boolean }) {
  const [src, setSrc] = useState(wide(image))
  const [broken, setBroken] = useState(false)
  const onError = () => {
    if (src?.endsWith('/hq720.jpg')) setSrc(src.replace('/hq720.jpg', '/mqdefault.jpg'))
    else setBroken(true)
  }
  // When the wide picture doesn't exist, YouTube sends a tiny grey
  // placeholder instead of an error, so treat that as missing too.
  const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (src?.includes('i.ytimg.com/') && e.currentTarget.naturalWidth <= 120) onError()
  }
  if (src && !broken && whole) {
    return (
      <div className={`thumb thumb-whole ${className}`}>
        <img className="thumb-blur" src={src} alt="" aria-hidden="true" loading="lazy" />
        <img className="thumb-pic" src={src} alt="" loading="lazy" onLoad={onLoad} onError={onError} />
      </div>
    )
  }
  if (src && !broken) {
    return <img className={`thumb ${className}`} src={src} alt="" loading="lazy" onLoad={onLoad} onError={onError} />
  }
  const tint = tints[site.length % tints.length]
  return (
    <div className={`thumb thumb-empty ${tint} ${className}`} aria-hidden="true">
      {site.charAt(0).toUpperCase()}
    </div>
  )
}

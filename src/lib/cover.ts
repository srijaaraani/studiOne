// Picking your own cover picture. You choose any image from your gallery;
// it's cropped from the center to the card's shape and shrunk to a small
// JPEG, so it saves and syncs quickly.

export const LINK_RATIO = 16 / 9 // link cards: the same wide shape as thumbnails
export const GROUP_RATIO = 1     // group cards: the same square as the group cover

// Opens the phone's picker (gallery) and gives back the chosen image file.
export function pickImage(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.style.display = 'none'
    input.onchange = () => { resolve(input.files?.[0] ?? null); input.remove() }
    // Closing the picker without a choice changes nothing
    input.oncancel = () => { resolve(null); input.remove() }
    document.body.appendChild(input)
    input.click()
  })
}

type Decoded = { source: CanvasImageSource; w: number; h: number; done: () => void }

const loadImg = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const i = new Image()
  i.onload = () => resolve(i)
  i.onerror = () => reject(new Error('decode'))
  i.src = src
})

// Many phone cameras save photos as HEIC, which browsers can't open by
// themselves. Spot one from its first bytes (the name or type isn't always
// given), and convert it with a decoder that's only downloaded when needed.
async function isHeicFile(file: File) {
  if (/heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)) return true
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const tag = String.fromCharCode(...head.slice(4, 12))
  return /^ftyp(heic|heix|hevc|hevx|heim|heis|hevm|hevs|mif1|msf1)$/.test(tag)
}

async function decodeHeic(file: File): Promise<Decoded> {
  const { heicTo } = await import('heic-to/csp')
  const bmp = await heicTo({ blob: file, type: 'bitmap' })
  return { source: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() }
}

// Phones hand over pictures in different ways, so try a few ways to open
// one: the fastest first, then the older ones.
async function decode(file: File): Promise<Decoded> {
  if (await isHeicFile(file)) return decodeHeic(file)
  if ('createImageBitmap' in window) {
    // Some browsers don't take the rotation option, and very large pictures can
    // be too big to open whole, so also try plain, then shrunk while opening
    const tries: (ImageBitmapOptions | undefined)[] = [
      { imageOrientation: 'from-image' }, undefined, { resizeWidth: 2400, resizeQuality: 'high', imageOrientation: 'from-image' },
    ]
    for (const opts of tries) {
      try {
        const bmp = opts ? await createImageBitmap(file, opts) : await createImageBitmap(file)
        return { source: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() }
      } catch { /* try the next way */ }
    }
  }
  try {
    const url = URL.createObjectURL(file)
    const img = await loadImg(url)
    return { source: img, w: img.naturalWidth, h: img.naturalHeight, done: () => URL.revokeObjectURL(url) }
  } catch { /* try the next way */ }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error('read'))
    r.readAsDataURL(file)
  })
  const img = await loadImg(dataUrl)
  return { source: img, w: img.naturalWidth, h: img.naturalHeight, done: () => {} }
}

// What the file really is, from its first bytes (a name can say .png when it
// isn't one, as with some downloads)
function realKind(head: Uint8Array): string | null {
  const txt = (a: number, b: number) => String.fromCharCode(...head.slice(a, b))
  if (head[0] === 0x89 && txt(1, 4) === 'PNG') return 'PNG'
  if (head[0] === 0xff && head[1] === 0xd8) return 'JPEG'
  if (txt(0, 4) === 'RIFF' && txt(8, 12) === 'WEBP') return 'WebP'
  if (txt(0, 3) === 'GIF') return 'GIF'
  if (txt(4, 8) === 'ftyp') return /avi[fs]/.test(txt(8, 12)) ? 'AVIF' : /hei|hev|mif1|msf1/.test(txt(8, 12)) ? 'HEIC' : 'a video or photo container'
  const start = txt(0, 64).trimStart().toLowerCase()
  if (start.startsWith('<svg') || start.startsWith('<?xml')) return 'SVG'
  if (start.startsWith('<!doctype html') || start.startsWith('<html')) return 'a web page, not a picture'
  return null
}

// Says plainly why a picture couldn't be used
async function explain(file: File) {
  const type = file.type || file.name.split('.').pop() || 'unknown type'
  if (file.size === 0) return "That picture didn't come through from the gallery. If it's only in the cloud, download it to your phone first and try again."
  if (/heic|heif/i.test(type) || /\.(heic|heif)$/i.test(file.name)) return "That HEIC photo couldn't be converted. Check you're online and try again, or use a screenshot of it."
  const mb = (file.size / 1048576).toFixed(1)
  let kind: string | null = null
  try { kind = realKind(new Uint8Array(await file.slice(0, 64).arrayBuffer())) } catch { /* keep the plain message */ }
  const named = /png/i.test(type) ? 'PNG' : /jpe?g/i.test(type) ? 'JPEG' : /webp/i.test(type) ? 'WebP' : null
  if (kind === 'a web page, not a picture') return "That file is a web page saved with a picture's name, not a picture. Save the picture itself, or use a screenshot of it."
  if (kind && named && kind !== named) return `That file is named as a ${named} but is really ${/^[A-Z]/.test(kind) ? `a ${kind} file` : kind}, and this browser can't open it (${mb} MB). A screenshot of it will work.`
  return `That picture couldn't be opened (${kind ?? type}, ${mb} MB). A screenshot of it will work.`
}

// Crops the middle of the image to the given shape and returns a JPEG data URL.
export async function cropToCover(file: File, ratio: number, width = 720): Promise<string> {
  let pic: Decoded
  try {
    pic = await decode(file)
  } catch {
    throw new Error(await explain(file))
  }
  try {
    const { w, h } = pic
    if (!w || !h) throw new Error(await explain(file))
    // The largest box of the right shape that fits, centered
    let cw = w, ch = w / ratio
    if (ch > h) { ch = h; cw = h * ratio }
    const sx = (w - cw) / 2, sy = (h - ch) / 2
    const outW = Math.min(width, Math.round(cw))
    const outH = Math.round(outW / ratio)
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error(await explain(file))
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(pic.source, sx, sy, cw, ch, 0, 0, outW, outH)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    pic.done()
  }
}

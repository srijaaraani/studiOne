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

// Phones hand over pictures in different ways, so try a few ways to open
// one: the fastest first, then the older ones.
async function decode(file: File): Promise<Decoded> {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { source: bmp, w: bmp.width, h: bmp.height, done: () => bmp.close() }
    } catch { /* try the next way */ }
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

// Says plainly why a picture couldn't be used
function explain(file: File) {
  const type = file.type || file.name.split('.').pop() || 'unknown type'
  if (file.size === 0) return "That picture didn't come through from the gallery. If it's only in the cloud, download it to your phone first and try again."
  if (/heic|heif/i.test(type) || /\.(heic|heif)$/i.test(file.name)) return "That picture is in HEIC format, which can't be opened here yet. A screenshot of it, or a JPEG, will work."
  return `That picture couldn't be opened (${type}, ${(file.size / 1048576).toFixed(1)} MB).`
}

// Crops the middle of the image to the given shape and returns a JPEG data URL.
export async function cropToCover(file: File, ratio: number, width = 720): Promise<string> {
  let pic: Decoded
  try {
    pic = await decode(file)
  } catch {
    throw new Error(explain(file))
  }
  try {
    const { w, h } = pic
    if (!w || !h) throw new Error(explain(file))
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
    if (!ctx) throw new Error(explain(file))
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(pic.source, sx, sy, cw, ch, 0, 0, outW, outH)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    pic.done()
  }
}

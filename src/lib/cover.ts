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

// Crops the middle of the image to the given shape and returns a JPEG data URL.
export async function cropToCover(file: File, ratio: number, width = 720): Promise<string> {
  // Read the file as a data URL (works everywhere, unlike blob: links)
  const url = await new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(new Error("That image couldn't be opened"))
    r.readAsDataURL(file)
  })
  {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error("That image couldn't be opened"))
      i.src = url
    })
    const w = img.naturalWidth, h = img.naturalHeight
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
    if (!ctx) throw new Error("That image couldn't be opened")
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, sx, sy, cw, ch, 0, 0, outW, outH)
    return canvas.toDataURL('image/jpeg', 0.82)
  }
}

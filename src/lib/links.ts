// Helpers for links: pulling a link out of shared text, naming its site,
// and fetching its title and thumbnail.
import { Capacitor, CapacitorHttp } from '@capacitor/core'

// Shared text is often "Look at this https://..." so we find the link inside it.
export function extractUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>"']+/i)
  if (m) return m[0].replace(/[).,!?]+$/, '')
  const bare = text.trim().match(/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/\S*)?$/i)
  return bare ? `https://${bare[0]}` : null
}

export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\.|^m\./, '')
  } catch {
    return url
  }
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}

export type Preview = { title?: string; image?: string }

// Looks at the page's "og" tags, the same ones apps use for link previews.
// Some sites (like Instagram) hide these unless you're logged in, so a
// link can end up with no thumbnail. That's expected.
export async function fetchPreview(url: string): Promise<Preview> {
  const out: Preview = {}
  const yt = youtubeId(url)
  if (yt) out.image = `https://i.ytimg.com/vi/${yt}/hq720.jpg`
  if (!Capacitor.isNativePlatform()) {
    // Browsers can't read other sites, so ask our small Vercel function instead
    try {
      const r = await fetch(`/api/preview?url=${encodeURIComponent(url)}`)
      if (r.ok) {
        const p = (await r.json()) as Preview
        if (p.title) out.title = p.title
        if (p.image && !out.image) out.image = p.image
      }
    } catch { /* no preview is fine */ }
    return out
  }

  try {
    const res = await CapacitorHttp.get({
      url,
      headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Mobile Safari/537.36' },
      connectTimeout: 8000,
      readTimeout: 8000,
    })
    if (typeof res.data !== 'string') return out
    const doc = new DOMParser().parseFromString(res.data, 'text/html')
    const meta = (...names: string[]) => {
      for (const n of names) {
        const el = doc.querySelector(`meta[property="${n}"], meta[name="${n}"]`)
        const c = el?.getAttribute('content')?.trim()
        if (c) return c
      }
    }
    const title = meta('og:title', 'twitter:title') || doc.querySelector('title')?.textContent?.trim()
    const image = meta('og:image', 'og:image:url', 'twitter:image', 'twitter:image:src')
    if (title) out.title = title.slice(0, 200)
    if (image && !out.image) out.image = new URL(image, res.url || url).href
  } catch {
    // No preview is fine: the link still saves.
  }
  return out
}

export function openLink(url: string) {
  if (Capacitor.isNativePlatform()) window.location.href = url // Android opens it in the right app
  else window.open(url, '_blank', 'noopener')
}

// Some sites send titles with HTML codes like &#039; in place of an
// apostrophe. This turns them back into the real characters.
export const cleanTitle = (s?: string) => s
  ?.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')

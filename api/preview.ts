// Runs on Vercel, not in the browser. Browsers aren't allowed to read other
// websites, so the website version asks this small function to look up a
// link's title and thumbnail (the phone app does this by itself).
export default async function handler(req: { query: { url?: string } }, res: {
  status: (n: number) => { json: (b: unknown) => void }
  setHeader: (k: string, v: string) => void
}) {
  const url = String(req.query.url ?? '')
  if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'bad url' })
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; studiOnePreview/1.0)' },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    })
    const html = (await r.text()).slice(0, 500_000)
    const meta = (name: string) => {
      const re = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, 'i')
      const tag = html.match(re)?.[0]
      return tag?.match(/content=["']([^"']*)["']/i)?.[1]
    }
    const decode = (s?: string) => s
      ?.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
    const title = decode(meta('og:title') ?? meta('twitter:title') ?? html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1])?.trim()
    const img = decode(meta('og:image') ?? meta('twitter:image'))
    const image = img ? new URL(img, r.url || url).href : undefined
    res.setHeader('Cache-Control', 's-maxage=86400')
    return res.status(200).json({ title: title?.slice(0, 200), image })
  } catch {
    return res.status(200).json({})
  }
}

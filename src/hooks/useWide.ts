// True on laptop-size screens (the same width where the layout widens in index.css)
import { useEffect, useState } from 'react'

const query = '(min-width: 900px)'

export function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

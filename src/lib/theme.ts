// Light or dark. Dark is the default; the choice is kept on this device.
// index.html applies it before the page draws, so there's no flash.
import { useCallback, useState } from 'react'

export type Theme = 'light' | 'dark'
const KEY = 'studione-theme'
const BAR = { light: '#FFFEF1', dark: '#212B37' }

export const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'

export function applyTheme(t: Theme) {
  if (t === 'light') document.documentElement.dataset.theme = 'light'
  else delete document.documentElement.dataset.theme
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', BAR[t])
  try { localStorage.setItem(KEY, t) } catch { /* private mode: just don't remember */ }
}

export function useTheme() {
  const [theme, set] = useState<Theme>(currentTheme)
  const toggle = useCallback(() => {
    const next: Theme = currentTheme() === 'light' ? 'dark' : 'light'
    applyTheme(next); set(next)
  }, [])
  return { theme, toggle }
}

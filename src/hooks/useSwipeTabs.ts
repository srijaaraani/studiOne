// Swipe left or right to move between a page's own tabs (like Today,
// Timeline and The bigger picture in Laps). It never moves between
// Home, Stash and Laps.
// A swipe is ignored when it starts:
// - near the screen's left or right edge, where Android's back gesture lives
// - inside something that scrolls sideways (The bigger picture's table), so that scrolls instead
// - inside a sheet or a text box
import { useRef } from 'react'

const EDGE = 28, MIN = 60

function scrollsSideways(el: Element | null): boolean {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const s = getComputedStyle(e)
    if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) return true
  }
  return false
}

export function useSwipeTabs<T extends string>(tabs: T[], current: T, go: (t: T) => void, enabled = true) {
  const start = useRef<{ x: number; y: number; t: number } | null>(null)
  return {
    onTouchStart: (e: React.TouchEvent) => {
      start.current = null
      if (!enabled || e.touches.length !== 1) return
      const t = e.touches[0]
      const target = e.target as Element
      if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return
      if (target.closest('.sheet, input, textarea, select') || scrollsSideways(target)) return
      start.current = { x: t.clientX, y: t.clientY, t: Date.now() }
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s = start.current
      start.current = null
      if (!s) return
      const t = e.changedTouches[0]
      const dx = t.clientX - s.x, dy = t.clientY - s.y
      if (Math.abs(dx) < MIN || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - s.t > 700) return
      const i = tabs.indexOf(current) + (dx < 0 ? 1 : -1)
      if (i >= 0 && i < tabs.length) go(tabs[i])
    },
  }
}

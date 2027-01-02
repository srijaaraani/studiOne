// Swipe left or right to move between a page's own tabs (like Today,
// Lap-wise and The bigger picture in Laps). It never moves between
// Home, Stash, Laps and Mandala.
// On a phone: a finger swipe. On a computer: a two-finger sideways swipe on
// the trackpad, or dragging sideways with the mouse.
// A swipe is ignored when it starts:
// - near the screen's left or right edge, where Android's back gesture lives
// - inside something that scrolls sideways (The bigger picture's table), so that scrolls instead
// - inside a sheet or a text box
import { useEffect, useRef } from 'react'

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
  const mouse = useRef<{ x: number; y: number; t: number } | null>(null)
  const swallowClick = useRef(false)
  const step = (dir: 1 | -1) => {
    const i = tabs.indexOf(current) + dir
    if (i >= 0 && i < tabs.length) go(tabs[i])
  }
  const stepRef = useRef(step)
  stepRef.current = step
  const on = useRef(enabled)
  on.current = enabled

  // Trackpad: a sideways two-finger swipe moves one tab, then waits for the
  // swipe to finish before it can move again
  useEffect(() => {
    let sum = 0, last = 0, lockedUntil = 0
    const wheel = (e: WheelEvent) => {
      if (!on.current || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return
      const target = e.target as Element
      if (target.closest?.('.sheet, input, textarea, select') || scrollsSideways(target)) return
      const now = Date.now()
      if (now < lockedUntil) { lockedUntil = now + 250; return }
      if (now - last > 200) sum = 0
      last = now
      sum += e.deltaX
      if (Math.abs(sum) > 90) { stepRef.current(sum > 0 ? 1 : -1); sum = 0; lockedUntil = now + 450 }
    }
    window.addEventListener('wheel', wheel, { passive: true })
    return () => window.removeEventListener('wheel', wheel)
  }, [])

  return {
    // Mouse: press, drag sideways and let go
    onMouseDown: (e: React.MouseEvent) => {
      mouse.current = null
      if (!enabled || e.button !== 0) return
      const target = e.target as Element
      if (target.closest('.sheet, input, textarea, select') || scrollsSideways(target)) return
      mouse.current = { x: e.clientX, y: e.clientY, t: Date.now() }
    },
    onMouseUp: (e: React.MouseEvent) => {
      const s = mouse.current
      mouse.current = null
      if (!s) return
      const dx = e.clientX - s.x, dy = e.clientY - s.y
      // Quicker than a press-and-hold, so dragging a lap to reorder it never counts
      if (Math.abs(dx) < MIN * 1.5 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - s.t > 440) return
      swallowClick.current = true
      window.getSelection()?.removeAllRanges()
      step(dx < 0 ? 1 : -1)
    },
    // The click that ends a mouse swipe shouldn't also tick a lap
    onClickCapture: (e: React.MouseEvent) => {
      if (swallowClick.current) { e.preventDefault(); e.stopPropagation(); swallowClick.current = false }
    },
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
      step(dx < 0 ? 1 : -1)
    },
  }
}

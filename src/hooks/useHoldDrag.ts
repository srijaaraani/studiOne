// Laps on the Today list: press and hold a lap to pick it up.
// - Let go without moving: its options open, same as before.
// - Keep holding and move: drag it onto another lap to swap places in your
//   list. It takes that lap's place and the rest shift along.
// A quick tap is still a tap (mark it), and a swipe still scrolls the page.
// On a computer, right-click opens the options; press, hold and drag works too.
import { useCallback, useEffect, useRef, useState } from 'react'

type Press = { id: string; x: number; y: number; picked: boolean; dragging: boolean; el: HTMLElement; pointer: number }

export function useHoldDrag({ onHold, onDrop, ms = 450, off = false }: {
  onHold: (id: string) => void; onDrop: (id: string, toId: string) => void; ms?: number; off?: boolean
}) {
  const press = useRef<Press | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const swallowClick = useRef(false)
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; over: string | null } | null>(null)
  const [picked, setPicked] = useState<string | null>(null)

  // While a lap is picked up, stop the page from scrolling under the finger
  useEffect(() => {
    const stop = (e: TouchEvent) => { if (press.current?.picked) e.preventDefault() }
    document.addEventListener('touchmove', stop, { passive: false })
    return () => document.removeEventListener('touchmove', stop)
  }, [])

  const end = useCallback(() => {
    window.clearTimeout(timer.current)
    press.current = null
    setDrag(null); setPicked(null)
  }, [])

  const overAt = (x: number, y: number, self: string) => {
    const hit = document.elementsFromPoint(x, y).map((e) => (e as HTMLElement).closest?.('[data-lap-id]') as HTMLElement | null)
      .find((e) => e && e.dataset.lapId !== self)
    return hit?.dataset.lapId ?? null
  }

  const bind = (id: string) => (off ? {} : {
    'data-lap-id': id,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return
      swallowClick.current = false
      press.current = { id, x: e.clientX, y: e.clientY, picked: false, dragging: false, el: e.currentTarget, pointer: e.pointerId }
      timer.current = window.setTimeout(() => {
        const p = press.current
        if (!p) return
        p.picked = true
        swallowClick.current = true
        try { p.el.setPointerCapture(p.pointer) } catch { /* fine */ }
        navigator.vibrate?.(12)
        setPicked(id)
      }, ms)
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = press.current
      if (!p) return
      const dx = e.clientX - p.x, dy = e.clientY - p.y
      if (!p.picked) { if (Math.hypot(dx, dy) > 10) { window.clearTimeout(timer.current); press.current = null } return }
      if (!p.dragging && Math.hypot(dx, dy) > 6) p.dragging = true
      if (p.dragging) setDrag({ id, dx, dy, over: overAt(e.clientX, e.clientY, id) })
    },
    onPointerUp: (e: React.PointerEvent) => {
      const p = press.current
      if (p?.picked) {
        if (p.dragging) { const to = overAt(e.clientX, e.clientY, id); if (to) onDrop(id, to) }
        // A moment after the finger lifts, so that lift can't land on the sheet it opens
        else window.setTimeout(() => onHold(id), 60)
      }
      end()
    },
    onPointerCancel: end,
    onClickCapture: (e: React.MouseEvent) => {
      if (swallowClick.current) { e.preventDefault(); e.stopPropagation(); swallowClick.current = false }
    },
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); end(); onHold(id) },
  })

  return { bind, drag, picked }
}

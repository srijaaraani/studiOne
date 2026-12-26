// Press and hold (about half a second) to open a card's options.
// On a computer, right-click does the same. A normal tap still works as a tap.
import { useRef } from 'react'

export function useLongPress(onHold: () => void, ms = 450) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<{ x: number; y: number } | null>(null)
  const held = useRef(false)

  const cancel = () => { window.clearTimeout(timer.current); start.current = null }

  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return
      held.current = false
      start.current = { x: e.clientX, y: e.clientY }
      timer.current = window.setTimeout(() => {
        held.current = true
        navigator.vibrate?.(12)
        onHold()
      }, ms)
    },
    onPointerMove: (e: React.PointerEvent) => {
      // Scrolling or dragging isn't a hold
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) cancel()
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    // Stop the tap that ends a hold from also opening the card
    onClickCapture: (e: React.MouseEvent) => {
      if (held.current) { e.preventDefault(); e.stopPropagation(); held.current = false }
    },
    onContextMenu: (e: React.MouseEvent) => { e.preventDefault(); cancel(); onHold() },
  }
}

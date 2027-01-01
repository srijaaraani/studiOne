// The bigger picture: every lap as a row and every day as a column, each
// headed with its date ("Jan 1"), so you can see the laps stack up over time.
// It opens scrolled to today. Tap a past or today's cell to fix it.
import { useEffect, useRef } from 'react'
import { isOn, isDone, lapScore, type Lap } from '../lib/laps'
import { addDays, parse, today, daysBetween } from '../lib/days'
import { IconCheck } from './icons'

// The name column is wide enough for the longest name in two lines at most
const NAME_MIN = 110, NAME_MAX = 190, DAY = 44
let ctx: CanvasRenderingContext2D | null = null
function nameWidth(laps: Lap[]) {
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return NAME_MIN
  ctx.font = '500 12.5px Poppins, system-ui, sans-serif'
  let need = NAME_MIN
  for (const l of laps) {
    const words = l.title.split(/\s+/)
    const longest = Math.max(...words.map((w) => ctx!.measureText(w).width))
    const half = ctx.measureText(l.title).width / 2
    need = Math.max(need, Math.ceil(Math.max(longest, half * 1.2)) + 28)
  }
  return Math.min(NAME_MAX, need)
}

const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n * 10) / 10))

export default function BiggerPicture({ laps, onCell }: { laps: Lap[]; onCell: (l: Lap, day: string) => void }) {
  const day = today()
  const scroller = useRef<HTMLDivElement>(null)
  const first = laps.reduce((m, l) => (l.start < m ? l.start : m), day)
  const n = Math.max(1, daysBetween(first, day) + 1)
  const days = Array.from({ length: n }, (_, i) => addDays(first, i))
  // Each date is one header, like "Jan 1"
  const label = (d: string) => parse(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const nw = nameWidth(laps)
  useEffect(() => { const s = scroller.current; if (s) s.scrollLeft = s.scrollWidth }, [])

  return (
    <div className="bp" ref={scroller} style={{ '--bp-name': `${nw}px` } as React.CSSProperties}>
      <table className="bp-table bp-rows" style={{ width: nw + days.length * DAY }}>
        <colgroup>
          <col style={{ width: nw }} />
          {days.map((d) => <col key={d} style={{ width: DAY }} />)}
        </colgroup>
        <thead>
          <tr className="bp-days">
            <th className="bp-corner" />
            {days.map((d) => <th key={d} className={d === day ? 'bp-today' : ''}>{label(d)}</th>)}
          </tr>
        </thead>
        <tbody>
          {laps.map((l) => (
            <tr key={l.id}>
              <th className="bp-name" title={l.title}><span>{l.title}</span></th>
              {days.map((d) => {
                if (!isOn(l, d)) return <td key={d} className="bp-cell bp-off" />
                const done = isDone(l, d)
                const v = l.log[d]
                const state = done ? 'bp-done' : v !== undefined && lapScore(l, d) > 0 ? 'bp-part' : d < day ? 'bp-miss' : 'bp-open'
                return (
                  <td key={d} className={`bp-cell ${state} ${d === day ? 'bp-now' : ''}`}>
                    <button type="button" onClick={() => onCell(l, d)} aria-label={`${l.title}, ${d}`}>
                      {l.kind === 'check' ? (done ? <IconCheck width={14} height={14} /> : null) : (v !== undefined ? compact(v) : null)}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

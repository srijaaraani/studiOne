// The bigger picture: every lap as a row and every day as a column, each
// headed with its date ("Jan 1"), so you can see the laps stack up over time.
// It runs 3 months ahead of today and opens on today. Tap a past or today's
// cell to fix it; days ahead stay empty until they come.
import { useEffect, useRef } from 'react'
import { isOn, isDone, lapScore, endOf, type Lap } from '../lib/laps'
import { addDays, parse, today, daysBetween, ymd } from '../lib/days'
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
    need = Math.max(need, Math.ceil(Math.max(longest, half * 1.2)) + 40)
  }
  return Math.min(NAME_MAX, need)
}

const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n * 10) / 10))

export default function BiggerPicture({ laps, onCell }: { laps: Lap[]; onCell: (l: Lap, day: string) => void }) {
  const day = today()
  const scroller = useRef<HTMLDivElement>(null)
  // The sheet runs from the first lap's start to 3 months ahead of today
  // (or the last day any lap runs, if that's sooner). It moves forward each
  // day. Days ahead are only drawn, empty, and nothing is stored for them.
  const first = laps.reduce((m, l) => (l.start < m ? l.start : m), day)
  const ahead3 = (() => { const d = parse(day); d.setMonth(d.getMonth() + 3); return ymd(d) })()
  const lastRun = laps.reduce((m, l) => (endOf(l) > m ? endOf(l) : m), day)
  const last = lastRun < ahead3 ? lastRun : ahead3
  const n = Math.max(1, daysBetween(first, last) + 1)
  const days = Array.from({ length: n }, (_, i) => addDays(first, i))
  // Each date is one header, like "Jan 1"
  const label = (d: string) => parse(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const nw = nameWidth(laps)
  // Open on today, with the few days before it in view
  const todayAt = daysBetween(first, day)
  useEffect(() => { const s = scroller.current; if (s) s.scrollLeft = Math.max(0, (todayAt - 3) * DAY) }, [todayAt])

  return (
    <div className="bp bp-sheet" ref={scroller} style={{ '--bp-name': `${nw}px` } as React.CSSProperties}>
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
                const ahead = d > day
                return (
                  <td key={d} className={`bp-cell ${state} ${d === day ? 'bp-now' : ''} ${ahead ? 'bp-ahead' : ''}`}>
                    <button type="button" onClick={() => onCell(l, d)} aria-label={`${l.title}, ${d}`} disabled={ahead}>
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

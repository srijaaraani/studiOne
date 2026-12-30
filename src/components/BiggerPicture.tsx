// The bigger picture: every day as a row and every lap as a column,
// month by month, so you can see the laps stack up over time.
// Tap a past or today's cell to fix it.
import { useEffect, useRef } from 'react'
import { isOn, isDone, lapScore, type Lap } from '../lib/laps'
import { addDays, parse, today, daysBetween } from '../lib/days'
import { IconCheck } from './icons'

const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n * 10) / 10))

export default function BiggerPicture({ laps, onCell }: { laps: Lap[]; onCell: (l: Lap, day: string) => void }) {
  const day = today()
  const scroller = useRef<HTMLDivElement>(null)
  const first = laps.reduce((m, l) => (l.start < m ? l.start : m), day)
  const n = Math.max(1, daysBetween(first, day) + 1)
  const days = Array.from({ length: n }, (_, i) => addDays(first, i))
  // Group the days by month
  const months: { label: string; days: string[] }[] = []
  for (const d of days) {
    const label = parse(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    if (!months.length || months[months.length - 1].label !== label) months.push({ label, days: [] })
    months[months.length - 1].days.push(d)
  }
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }) }, [])

  return (
    <div className="bp" ref={scroller}>
      {/* Columns share the width while they fit; past that, they keep
          their size and the table scrolls sideways */}
      <table className="bp-table" style={{ minWidth: `${72 + laps.length * 104}px` }}>
        <thead>
          <tr>
            <th className="bp-date" />
            {laps.map((l) => <th key={l.id} className="bp-lap" title={l.title}><span>{l.title}</span></th>)}
          </tr>
        </thead>
        {months.map((m) => (
          <tbody key={m.label}>
            <tr className="bp-month"><th colSpan={laps.length + 1}>{m.label}</th></tr>
            {m.days.map((d) => (
              <tr key={d} className={d === day ? 'bp-now' : ''}>
                <th className="bp-date">{parse(d).getDate()}<span className="muted"> {parse(d).toLocaleDateString('en-US', { weekday: 'narrow' })}</span></th>
                {laps.map((l) => {
                  if (!isOn(l, d)) return <td key={l.id} className="bp-cell bp-off" />
                  const done = isDone(l, d)
                  const v = l.log[d]
                  const state = done ? 'bp-done' : v !== undefined && lapScore(l, d) > 0 ? 'bp-part' : d < day ? 'bp-miss' : 'bp-open'
                  return (
                    <td key={l.id} className={`bp-cell ${state}`}>
                      <button type="button" onClick={() => onCell(l, d)} aria-label={`${l.title}, ${d}`}>
                        {l.kind === 'check' ? (done ? <IconCheck width={14} height={14} /> : null) : (v !== undefined ? compact(v) : null)}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}

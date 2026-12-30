// Today's progress as a ring, and the last 7 days as small bars.
// It updates the moment you tick a lap.
import { dayProgress, weekStreak, type Lap } from '../lib/laps'
import { IconFlame } from './icons'
import { addDays, parse } from '../lib/days'

function Ring({ score, size }: { score: number; size: number }) {
  const r = 42, c = 2 * Math.PI * r
  return (
    <svg className="ring" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="10" />
      {score > 0 && <circle cx="50" cy="50" r={r} fill="none" stroke="var(--ice)" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${c * score} ${c}`} transform="rotate(-90 50 50)" style={{ transition: 'stroke-dasharray 0.5s var(--ease)' }} />}
      <text x="50" y="57" textAnchor="middle" className="ring-num">{Math.round(score * 100)}%</text>
    </svg>
  )
}

export default function LapProgress({ laps, day }: { laps: Lap[]; day: string }) {
  const todayP = dayProgress(laps, day)
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(day, i - 6)
    return { d, ...dayProgress(laps, d) }
  })
  const counted = week.filter((w) => w.total > 0)
  const weekScore = counted.length ? counted.reduce((s, w) => s + w.score, 0) / counted.length : 0
  const weeks = weekStreak(laps, day)
  return (
    <aside className="progress" aria-label="Your progress">
      <div className="progress-today">
        <Ring score={todayP.score} size={72} />
        <div>
          <p className="progress-big">{todayP.total ? `${todayP.done} of ${todayP.total}` : 'Nothing today'}</p>
          <p className="muted small">done today</p>
          {weeks > 0 && <p className="week-streak" title="Weeks in a row with no lap missed twice"><IconFlame width={14} height={14} />{weeks === 1 ? '1 week kept' : `${weeks} weeks in a row`}</p>}
        </div>
      </div>
      <div className="progress-week">
        <div className="bars">
          {week.map((w) => (
            <div key={w.d} className={`bar-col ${w.d === day ? 'bar-today' : ''}`} title={`${Math.round(w.score * 100)}%`}>
              <span className="bar-track"><span className="bar-fill" style={{ height: `${Math.max(w.total ? 4 : 0, w.score * 100)}%` }} /></span>
              <span className="bar-day">{parse(w.d).toLocaleDateString('en-US', { weekday: 'narrow' })}</span>
            </div>
          ))}
        </div>
        <p className="muted small progress-week-label">Last 7 days · {Math.round(weekScore * 100)}%</p>
      </div>
    </aside>
  )
}

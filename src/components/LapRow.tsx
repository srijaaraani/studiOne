// One lap on today's list. A done / not done lap is one tap.
// After a missed day it shows a gentle nudge (never miss twice).
// A lap with a target opens a small sheet to enter how much you did.
// A glowing green dot in the corner shows today's target is hit (target laps only).
import { useLongPress } from '../hooks/useLongPress'
import { isDone, isOn, lapScore, lapStreak, targetOn, type Lap } from '../lib/laps'
import { addDays, daysBetween } from '../lib/days'
import { IconCheck, IconFlame } from './icons'

const num = (n: number) => n.toLocaleString('en-US')

export default function LapRow({ lap, day, onTap, onHold, selecting, selected, handlers, className = '', style }: {
  lap: Lap; day: string; onTap: () => void; onHold?: () => void; selecting?: boolean; selected?: boolean
  handlers?: object; className?: string; style?: React.CSSProperties
}) {
  const done = isDone(lap, day)
  const v = lap.log[day]
  const hold = useLongPress(onHold ?? (() => {}))
  const dayN = daysBetween(lap.start, day) + 1
  const target = targetOn(lap, day)
  const sub = lap.kind === 'target'
    ? `${v === undefined ? '0' : num(v)} / ${num(target)}${lap.unit ? ` ${lap.unit}` : ''}`
    : `Day ${dayN}`
  const pct = lap.kind === 'target' && target ? Math.min(1, (v ?? 0) / target) : 0
  // Never miss twice: one missed day is fine, so the nudge only shows the
  // day after a miss, and only until today's is done. Doing part of a
  // target counts as showing up.
  const yesterday = addDays(day, -1)
  const nudge = !done && isOn(lap, yesterday) && lapScore(lap, yesterday) === 0
  const streak = lapStreak(lap, day)
  return (
    <button type="button" className={`lap-row ${done && !selecting ? 'lap-done' : ''} ${selected ? 'is-selected' : ''} ${className}`} style={style}
      onClick={onTap} {...(handlers ?? (onHold ? hold : {}))}>
      {selecting
        ? <span className={`lap-tick lap-pick ${selected ? 'lap-pick-on' : ''}`}>{selected && <IconCheck width={16} height={16} />}</span>
        : <span className="lap-tick">{done && <IconCheck width={16} height={16} />}</span>}
      <span className="lap-text">
        <span className="lap-title">{lap.title}</span>
        <span className="lap-sub">
          {sub}
          {streak >= 2 && <span className="streak" title={`${streak} days in a row`}><IconFlame width={12} height={12} />{streak}</span>}
        </span>
        {lap.kind === 'target' && <span className="lap-bar"><span style={{ width: `${pct * 100}%` }} /></span>}
        {nudge && <span className="lap-nudge">Missed yesterday. Today keeps it going.</span>}
      </span>
      {lap.kind === 'target' && v !== undefined && v >= target && target > 0 && !selecting && <span className="lap-hit" role="img" aria-label="Target hit" />}
    </button>
  )
}

// One lap on today's list. A done / not done lap is one tap.
// A lap with a target opens a small sheet to enter how much you did.
import { useLongPress } from '../hooks/useLongPress'
import { isDone, type Lap } from '../lib/laps'
import { daysBetween } from '../lib/days'
import { IconCheck } from './icons'

const num = (n: number) => n.toLocaleString('en-US')

export default function LapRow({ lap, day, onTap, onHold }: { lap: Lap; day: string; onTap: () => void; onHold?: () => void }) {
  const done = isDone(lap, day)
  const v = lap.log[day]
  const hold = useLongPress(onHold ?? (() => {}))
  const dayN = daysBetween(lap.start, day) + 1
  const sub = lap.kind === 'target'
    ? `${v === undefined ? '0' : num(v)} / ${num(lap.target ?? 0)}${lap.unit ? ` ${lap.unit}` : ''}`
    : `Day ${dayN}`
  const pct = lap.kind === 'target' && lap.target ? Math.min(1, (v ?? 0) / lap.target) : 0
  return (
    <button type="button" className={`lap-row ${done ? 'lap-done' : ''}`} onClick={onTap} {...(onHold ? hold : {})}>
      <span className="lap-tick">{done && <IconCheck width={16} height={16} />}</span>
      <span className="lap-text">
        <span className="lap-title">{lap.title}</span>
        <span className="lap-sub">{sub}{lap.kind === 'target' && v !== undefined && !done ? ' · not yet' : ''}</span>
        {lap.kind === 'target' && <span className="lap-bar"><span style={{ width: `${pct * 100}%` }} /></span>}
      </span>
    </button>
  )
}

// For a lap with a target: how much did you do today?
// "Hit the target" is one tap; or type the real amount.
import { useState } from 'react'
import Sheet from './Sheet'
import { targetOn, type Lap } from '../lib/laps'

export default function LapLogSheet({ lap, day, onSet, onClose }: {
  lap: Lap; day: string; onSet: (v: number | undefined) => void; onClose: () => void
}) {
  const had = lap.log[day]
  const [amount, setAmount] = useState(had === undefined ? '' : String(had))
  const n = Number(amount)
  const ok = amount.trim() !== '' && Number.isFinite(n) && n >= 0
  const unit = lap.unit ? ` ${lap.unit}` : ''
  const target = targetOn(lap, day)
  return (
    <Sheet title={lap.title} onClose={onClose}>
      <p className="muted">Target: {target.toLocaleString('en-US')}{unit}</p>
      <button className="btn btn-primary btn-full" onClick={() => onSet(target)}>Hit the target</button>
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onSet(n) }}>
        <p className="field-label">Or how much you actually did</p>
        <div className="amount-row">
          <input className="input" inputMode="decimal" type="number" min={0} value={amount}
            onChange={(e) => setAmount(e.target.value)} placeholder={`0${unit}`} />
          <button className="btn btn-quiet" disabled={!ok}>Save</button>
        </div>
      </form>
      {had !== undefined && <button className="btn btn-ghost btn-full" onClick={() => onSet(undefined)}>Clear today</button>}
    </Sheet>
  )
}

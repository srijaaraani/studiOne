// Add or change a lap: its name, done / not done or a target,
// when it starts, and when it ends (or it keeps running).
import { useState } from 'react'
import Sheet from './Sheet'
import { targetOn, type Lap, type LapDraft } from '../lib/laps'
import { IconSelect, IconUp, IconDown } from './icons'
import { YEAR_END, today, short } from '../lib/days'

export default function LapSheet({ lap, onSave, onDelete, onClose, onSelectMany, onViewProgress, onMove, canMove }: {
  lap?: Lap; onSave: (d: LapDraft) => void; onDelete?: () => void; onClose: () => void; onSelectMany?: () => void
  onViewProgress?: () => void; onMove?: (dir: -1 | 1) => void; canMove?: [boolean, boolean]
}) {
  const [title, setTitle] = useState(lap?.title ?? '')
  const [kind, setKind] = useState<Lap['kind']>(lap?.kind ?? 'check')
  const [target, setTarget] = useState(lap?.target ? String(lap.target) : '')
  const [unit, setUnit] = useState(lap?.unit ?? '')
  const [start, setStart] = useState(lap?.start ?? today())
  const [ends, setEnds] = useState(!!lap?.end)
  const [end, setEnd] = useState(lap?.end ?? '')
  const [confirm, setConfirm] = useState(false)

  const t = Number(target)
  const ok = title.trim() !== '' && !!start
    && (kind === 'check' || (target.trim() !== '' && t > 0))
    && (!ends || (!!end && end >= start))

  return (
    <Sheet title={lap ? 'Edit lap' : 'New lap'} onClose={onClose}
      corner={onSelectMany && (
        <button type="button" className="icon-btn icon-sm sheet-corner" onClick={onSelectMany}
          aria-label="Select multiple" title="Select multiple"><IconSelect width={20} height={20} /></button>
      )}>
      <form onSubmit={(e) => {
        e.preventDefault()
        if (ok) onSave({ title, kind, target: kind === 'target' ? t : undefined, unit, start, end: ends ? end : undefined })
      }}>
        <input className="input" autoFocus={!lap} value={title} onChange={(e) => setTitle(e.target.value)}
          placeholder="Walk every day, learn to drive…" maxLength={60} />

        <p className="field-label">Each day</p>
        <div className="chips">
          <button type="button" className={`chip ${kind === 'check' ? 'chip-on' : ''}`} onClick={() => setKind('check')}>Done or not</button>
          <button type="button" className={`chip ${kind === 'target' ? 'chip-on' : ''}`} onClick={() => setKind('target')}>Has a target</button>
        </div>
        {kind === 'target' && (
          <div className="amount-row input-top">
            <input className="input" inputMode="decimal" type="number" min={0} value={target}
              onChange={(e) => setTarget(e.target.value)} placeholder="10000" aria-label="Target" />
            <input className="input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="steps" maxLength={16} aria-label="Unit" />
          </div>
        )}
        {lap?.kind === 'target' && kind === 'target' && t > 0 && t !== targetOn(lap, today()) && today() > start && (
          <p className="muted small input-top">The new target counts from today. Days before today stay measured against {targetOn(lap, today()).toLocaleString('en-US')}.</p>
        )}

        <p className="field-label">Starts</p>
        <input className="input date-input" type="date" value={start} onChange={(e) => setStart(e.target.value)} />

        <p className="field-label">Ends</p>
        <div className="chips">
          <button type="button" className={`chip ${!ends ? 'chip-on' : ''}`} onClick={() => setEnds(false)}>Keeps running</button>
          <button type="button" className={`chip ${ends ? 'chip-on' : ''}`} onClick={() => { setEnds(true); if (!end) setEnd(start > YEAR_END ? start : YEAR_END) }}>On a date</button>
        </div>
        {ends
          ? <input className="input date-input input-top" type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
          : <p className="muted small input-top">Runs until the end of your year, {short(YEAR_END)}.</p>}

        <button className="btn btn-primary btn-full" disabled={!ok}>{lap ? 'Save' : 'Add lap'}</button>
      </form>
      {onViewProgress && <button type="button" className="btn btn-quiet btn-full lap-progress-btn" onClick={onViewProgress}>View lap progress</button>}
      {onMove && (
        <div className="lap-order">
          <span className="muted small">Order in your list</span>
          <button type="button" className="icon-btn icon-sm" disabled={!canMove?.[0]} onClick={() => onMove(-1)} aria-label="Move up"><IconUp width={18} height={18} /></button>
          <button type="button" className="icon-btn icon-sm" disabled={!canMove?.[1]} onClick={() => onMove(1)} aria-label="Move down"><IconDown width={18} height={18} /></button>
        </div>
      )}
      {onDelete && (confirm
        ? <button className="btn btn-danger btn-full" onClick={onDelete}>Delete this lap and its days</button>
        : <button className="btn btn-ghost btn-full danger" onClick={() => setConfirm(true)}>Delete lap</button>)}
    </Sheet>
  )
}

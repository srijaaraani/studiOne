// Laps: today's laps to tick off, and a timeline of all of them.
import { useState } from 'react'
import { useLaps, isOn, isDone, endOf, type Lap } from '../lib/laps'
import { useStash } from '../lib/store'
import { today, short, long, parse, ymd, daysBetween, YEAR_END } from '../lib/days'
import LapRow from '../components/LapRow'
import LapSheet from '../components/LapSheet'
import LapLogSheet from '../components/LapLogSheet'
import LapProgress from '../components/LapProgress'
import BiggerPicture from '../components/BiggerPicture'
import { IconBinoculars, IconDown, IconUp } from '../components/icons'

// Tick a done / not done lap, or open the amount sheet for a target.
// Today by default; the bigger picture passes another day.
export function useLapTap() {
  const { setLog } = useLaps()
  const [logging, setLogging] = useState<{ lap: Lap; day: string } | null>(null)
  const day = today()
  const tap = (l: Lap, on: string = day) => {
    if (l.kind === 'check') setLog(l.id, on, isDone(l, on) ? undefined : 1)
    else setLogging({ lap: l, day: on })
  }
  const sheet = logging && (
    <LapLogSheet lap={logging.lap} day={logging.day} onClose={() => setLogging(null)}
      onSet={(v) => { setLog(logging.lap.id, logging.day, v); setLogging(null) }} />
  )
  return { tap, sheet, day }
}

function Timeline({ laps, onEdit }: { laps: Lap[]; onEdit: (l: Lap) => void }) {
  const { moveLap } = useLaps()
  const day = today()
  const from = laps.reduce((m, l) => (l.start < m ? l.start : m), day).slice(0, 8) + '01'
  const to = laps.reduce((m, l) => (endOf(l) > m ? endOf(l) : m), YEAR_END)
  const span = Math.max(1, daysBetween(from, to) + 1)
  const pos = (s: string) => (daysBetween(from, s) / span) * 100
  // Month marks along the top
  const months: { at: number; label: string }[] = []
  for (let d = parse(from); ymd(d) <= to; d.setMonth(d.getMonth() + 1)) {
    months.push({ at: pos(ymd(d)), label: d.toLocaleDateString('en-US', { month: 'short' })[0] })
  }
  return (
    <div className="timeline">
      <div className="tl-months">
        {months.map((m, i) => <span key={i} style={{ left: `${m.at}%` }}>{m.label}</span>)}
      </div>
      {laps.map((l, i) => {
        const a = pos(l.start), b = pos(endOf(l)) + 100 / span
        return (
          <div className="tl-row" key={l.id}>
            <button type="button" className="tl-main" onClick={() => onEdit(l)}>
              <span className="tl-title">{l.title}</span>
              <span className="tl-track">
                <span className="tl-today" style={{ left: `${pos(day)}%` }} />
                <span className={`tl-bar ${endOf(l) < day ? 'tl-past' : ''}`} style={{ left: `${a}%`, width: `${Math.max(1.5, b - a)}%` }} />
              </span>
              <span className="tl-dates">{short(l.start)} to {l.end ? short(l.end) : 'keeps running'}</span>
            </button>
            <span className="tl-move">
              <button type="button" className="icon-btn icon-sm" disabled={i === 0} onClick={() => moveLap(l.id, -1)} aria-label="Move up"><IconUp width={18} height={18} /></button>
              <button type="button" className="icon-btn icon-sm" disabled={i === laps.length - 1} onClick={() => moveLap(l.id, 1)} aria-label="Move down"><IconDown width={18} height={18} /></button>
            </span>
          </div>
        )
      })}
    </div>
  )
}

export default function LapsScreen() {
  const { laps, addLap, editLap, deleteLap, lapsSynced } = useLaps()
  const { session } = useStash()
  const { tap, sheet, day } = useLapTap()
  const [view, setView] = useState<'today' | 'timeline' | 'big'>('today')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Lap | null>(null)

  const on = laps.filter((l) => isOn(l, day))
  const soon = laps.filter((l) => l.start > day)

  return (
    <div className={`screen ${view === 'big' ? 'screen-wide' : ''}`}>
      <header className="topbar"><span className="brand">studiOne</span></header>
      <div className="screen-head">
        <h1>{view === 'big' ? 'The bigger picture' : 'Laps'}</h1>
        <p className="muted">{long(day)}</p>
      </div>

      {laps.length > 0 && (
        <div className="seg">
          <div className="chips">
            <button type="button" className={`chip ${view === 'today' ? 'chip-on' : ''}`} onClick={() => setView('today')}>Today</button>
            <button type="button" className={`chip ${view === 'timeline' ? 'chip-on' : ''}`} onClick={() => setView('timeline')}>Timeline</button>
          </div>
          <button type="button" className={`chip chip-round ${view === 'big' ? 'chip-on' : ''}`} onClick={() => setView('big')}
            aria-label="The bigger picture" title="The bigger picture"><IconBinoculars width={20} height={20} /></button>
        </div>
      )}

      {session && !lapsSynced && (
        <div className="hint">Laps are only on this phone for now. They'll back up once the database step is done.</div>
      )}

      {laps.length === 0 && (
        <div className="hint">
          Add a habit or something to learn, and pick the day it starts. Add the next one a few days later, so they <b>stack up one by one</b>.
        </div>
      )}

      {view === 'today' && laps.length > 0 && (
        <div className="laps-layout">
          <div className="laps-side">
            <LapProgress laps={laps} day={day} />
            <button type="button" className="btn btn-quiet btn-full add-new" onClick={() => setAdding(true)}>+ Add new</button>
          </div>
          <div className="laps-main">
          <div className="lap-list">
            {on.map((l) => <LapRow key={l.id} lap={l} day={day} onTap={() => tap(l)} onHold={() => setEditing(l)} />)}
            {on.length === 0 && <p className="muted">Nothing running today.</p>}
          </div>
          {soon.length > 0 && (
            <>
              <p className="label">Coming up</p>
              <div className="lap-list">
                {soon.map((l) => (
                  <button key={l.id} type="button" className="lap-row lap-soon" onClick={() => setEditing(l)}>
                    <span className="lap-text">
                      <span className="lap-title">{l.title}</span>
                      <span className="lap-sub">Starts {short(l.start)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          {on.length > 0 && <p className="muted small tip">Press and hold a lap to change it.</p>}
          </div>
        </div>
      )}

      {view === 'timeline' && laps.length > 0 && <Timeline laps={laps} onEdit={setEditing} />}

      {view === 'big' && laps.length > 0 && <BiggerPicture laps={laps} onCell={(l, d) => tap(l, d)} />}

      {/* Adding: next to the bottom bar on phones, under the progress card on wide screens.
          With no laps yet there's no progress card, so the round button shows everywhere. */}
      {(view === 'today' || laps.length === 0) && (
        <button className={`fab-round ${laps.length === 0 ? 'fab-round-always' : ''}`} type="button" aria-label="Add a lap" onClick={() => setAdding(true)}>+</button>
      )}

      {adding && <LapSheet onClose={() => setAdding(false)} onSave={(d) => { addLap(d); setAdding(false) }} />}
      {editing && (
        <LapSheet lap={editing} onClose={() => setEditing(null)}
          onSave={(d) => { editLap(editing.id, d); setEditing(null) }}
          onDelete={() => { deleteLap(editing.id); setEditing(null) }} />
      )}
      {sheet}
    </div>
  )
}

// Laps: today's laps to tick off, Lap-wise to see how each one is going,
// and The bigger picture.
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLaps, isOn, isDone, lapStats, everMarked, type Lap } from '../lib/laps'
import { useStash } from '../lib/store'
import { today, short, long } from '../lib/days'
import LapRow from '../components/LapRow'
import LapSheet from '../components/LapSheet'
import LapLogSheet from '../components/LapLogSheet'
import LapProgress from '../components/LapProgress'
import BiggerPicture from '../components/BiggerPicture'
import { IconBinoculars, IconTrash, IconStop, IconDownload } from '../components/icons'
import { exportLaps } from '../lib/exportLaps'
import { useSwipeTabs } from '../hooks/useSwipeTabs'
import SelectBar from '../components/SelectBar'
import Sheet from '../components/Sheet'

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

// Lap-wise tab: find a lap by any part of its name and open its page.
// Only laps marked at least once show here.
function LapSearch({ laps }: { laps: Lap[] }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const day = today()
  const marked = laps.filter(everMarked)
  const hits = marked.filter((l) => l.title.toLowerCase().includes(q.trim().toLowerCase()))
  if (!marked.length) return <p className="muted">Laps show here once you've marked them at least once.</p>
  return (
    <div className="lw-search">
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Search your laps" aria-label="Search your laps" />
      <div className="lap-list lw-results">
        {hits.map((l) => {
          const s = lapStats(l, day)
          return (
            <button key={l.id} type="button" className="lap-row" onClick={() => nav(`/laps/${l.id}`)}>
              <span className="lap-text">
                <span className="lap-title">{l.title}</span>
                <span className="lap-sub">{s.marked}/{s.days} {l.kind === 'check' ? 'days done' : 'days showed up'}</span>
              </span>
            </button>
          )
        })}
      </div>
      {hits.length === 0 && <p className="muted">No lap has "{q.trim()}" in its name.</p>}
    </div>
  )
}

export default function LapsScreen({ toast }: { toast: (m: string) => void }) {
  const { laps, addLap, editLap, deleteLap, moveLap, lapsSynced } = useLaps()
  const nav = useNavigate()
  const { session } = useStash()
  const { tap, sheet, day } = useLapTap()
  const [view, setView] = useState<'today' | 'lapwise' | 'big'>('today')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Lap | null>(null)
  const [selected, setSelected] = useState<Set<string> | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [exporting, setExporting] = useState(false)
  // Swipe between Today, Lap-wise and The bigger picture (not while selecting)
  const swipe = useSwipeTabs(['today', 'lapwise', 'big'], view, setView, laps.length > 0 && selected === null && !adding && !editing)
  const selecting = selected !== null
  const toggle = (id: string) => setSelected((x) => {
    const n = new Set(x ?? [])
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })
  const picked = laps.filter((l) => selected?.has(l.id))
  // Ending a lap today keeps its days in the bigger picture; a lap that
  // hasn't started yet can't end, so it's left as it is
  const endToday = () => {
    const can = picked.filter((l) => l.start <= day)
    can.forEach((l) => editLap(l.id, { title: l.title, kind: l.kind, target: l.target, unit: l.unit, start: l.start, end: day }))
    setSelected(null)
    toast(can.length === 1 ? '1 lap ends today' : `${can.length} laps end today`)
  }

  const on = laps.filter((l) => isOn(l, day))
  const soon = laps.filter((l) => l.start > day)

  return (
    <div className={`screen ${view === 'big' ? 'screen-wide' : ''}`} {...swipe}>
      <header className="topbar"><span className="brand">studiOne</span></header>
      <div className="screen-head">
        <h1>{view === 'big' ? 'The bigger picture' : 'Laps'}</h1>
        <p className="muted">{long(day)}</p>
      </div>

      {laps.length > 0 && (
        <div className="seg">
          <div className="chips">
            <button type="button" className={`chip ${view === 'today' ? 'chip-on' : ''}`} onClick={() => setView('today')}>Today</button>
            <button type="button" className={`chip ${view === 'lapwise' ? 'chip-on' : ''}`} onClick={() => setView('lapwise')}>Lap-wise</button>
          </div>
          <span className="seg-right">
          {view === 'big' && (
            <button type="button" className="chip chip-round" aria-label="Download as Excel" title="Download as Excel" disabled={exporting}
              onClick={async () => {
                setExporting(true)
                try {
                  const r = await exportLaps(laps)
                  if (r === 'needs-update') toast('Saving the Excel file on your phone comes with the next install file. It works on a laptop now.')
                } catch { toast("Couldn't make the Excel file just now") }
                setExporting(false)
              }}><IconDownload width={20} height={20} /></button>
          )}
          <button type="button" className={`chip chip-round ${view === 'big' ? 'chip-on' : ''}`} onClick={() => setView('big')}
            aria-label="The bigger picture" title="The bigger picture"><IconBinoculars width={20} height={20} /></button>
          </span>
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
            {!selecting && <button type="button" className="btn btn-primary btn-full add-new" onClick={() => setAdding(true)}>+ Add new</button>}
          </div>
          <div className="laps-main">
          <div className="lap-list">
            {on.map((l) => <LapRow key={l.id} lap={l} day={day} selecting={selecting} selected={!!selected?.has(l.id)}
              onTap={() => (selecting ? toggle(l.id) : tap(l))} onHold={() => (selecting ? toggle(l.id) : setEditing(l))} />)}
            {on.length === 0 && <p className="muted">Nothing running today.</p>}
          </div>
          {soon.length > 0 && (
            <>
              <p className="label">Coming up</p>
              <div className="lap-list">
                {soon.map((l) => (
                  <button key={l.id} type="button" className={`lap-row lap-soon ${selected?.has(l.id) ? 'is-selected' : ''}`}
                    onClick={() => (selecting ? toggle(l.id) : setEditing(l))}>
                    <span className="lap-text">
                      <span className="lap-title">{l.title}</span>
                      <span className="lap-sub">Starts {short(l.start)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
          {on.length > 0 && !selecting && <p className="muted small tip">Press and hold a lap to change it or select several.</p>}
          </div>
        </div>
      )}

      {view === 'lapwise' && laps.length > 0 && <LapSearch laps={laps} />}

      {view === 'big' && laps.length > 0 && <BiggerPicture laps={laps} onCell={(l, d) => tap(l, d)} />}

      {/* Adding: next to the bottom bar on phones, under the progress card on wide screens.
          With no laps yet there's no progress card, so the round button shows everywhere. */}
      {selecting && (
        <SelectBar count={picked.length} onCancel={() => setSelected(null)} actions={[
          { label: 'End today', icon: <IconStop />, onClick: endToday },
          { label: 'Delete laps', icon: <IconTrash />, onClick: () => setConfirmDelete(true), danger: true },
        ]} />
      )}
      {confirmDelete && (
        <Sheet title={`Delete ${picked.length === 1 ? '1 lap' : `${picked.length} laps`}?`} onClose={() => setConfirmDelete(false)}>
          <p className="muted">Their days go too, and this can't be undone. To stop a lap but keep its days, use End today instead.</p>
          <button className="btn btn-danger btn-full" onClick={() => {
            picked.forEach((l) => deleteLap(l.id))
            toast(picked.length === 1 ? 'Lap deleted' : `${picked.length} laps deleted`)
            setConfirmDelete(false); setSelected(null)
          }}>Delete</button>
          <button className="btn btn-ghost btn-full" onClick={() => setConfirmDelete(false)}>Cancel</button>
        </Sheet>
      )}

      {!selecting && (view === 'today' || laps.length === 0) && (
        <button className={`fab-round ${laps.length === 0 ? 'fab-round-always' : ''}`} type="button" aria-label="Add a lap" onClick={() => setAdding(true)}>+</button>
      )}

      {adding && <LapSheet onClose={() => setAdding(false)} onSave={(d) => { addLap(d); setAdding(false) }} />}
      {editing && (
        <LapSheet lap={editing} onClose={() => setEditing(null)}
          onViewProgress={() => { const id = editing.id; setEditing(null); nav(`/laps/${id}`) }}
          onMove={(dir) => moveLap(editing.id, dir)}
          canMove={[laps.findIndex((l) => l.id === editing.id) > 0, laps.findIndex((l) => l.id === editing.id) < laps.length - 1]}
          onSelectMany={() => { setSelected(new Set([editing.id])); setView('today'); setEditing(null) }}
          onSave={(d) => { editLap(editing.id, d); setEditing(null) }}
          onDelete={() => { deleteLap(editing.id); setEditing(null) }} />
      )}
      {sheet}
    </div>
  )
}

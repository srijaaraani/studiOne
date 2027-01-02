// Mandala, in its own words:
// - Grid: this page, your main goal in the centre with 8 sub-grids around it
// - Macro-grid: tap a sub-grid to open its own 3x3 grid
// - Micro grid: press and hold (or right-click) a box in a macro-grid, then
//   "Make a micro grid". After that, tapping the box opens it.
// - Achieved: the same press-and-hold marks a box as achieved. It's a vision
//   board, not a tracker: a box is simply got or not yet, and its sub-grid
//   fills up as its boxes are achieved (out of all 8). Boxes inside a micro
//   grid can be marked achieved the same way.
// Every Mandala page keeps the same header height, so the grid never jumps:
// the overview shows "Mandala" and its brief; inner pages show the path in grey.
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useRef, useState } from 'react'
import { useMandala, COLORS, CENTER, AROUND, type Item } from '../lib/mandala'
import { useStash } from '../lib/store'
import { useLongPress } from '../hooks/useLongPress'
import CellText from '../components/CellText'
import Sheet from '../components/Sheet'
import ActionRow from '../components/ActionRow'
import EditableTitle from '../components/EditableTitle'
import { IconCheck, IconTrash } from '../components/icons'
import TopBar from '../components/TopBar'

const tint = (c: string) => ({ '--tint': c } as React.CSSProperties)
const filled = (xs: string[]) => xs.filter(Boolean).length

function Dots({ of, done }: { of: string[]; done?: boolean[] }) {
  return (
    <span className="md-dots" aria-hidden="true">
      {of.map((x, k) => <span key={k} className={done?.[k] ? 'got' : x ? 'on' : ''} />)}
    </span>
  )
}

// Inner pages: the path in grey where "Mandala" and its brief sit on the overview
function MdPath({ parts, level }: { parts: { label: string; to?: string }[]; level: string }) {
  return (
    <div className="screen-head md-head">
      <h1 className="md-path">
        <Link to="/mandala">Mandala</Link>
        {parts.map((p, n) => (
          <span key={n}><span className="md-sep" aria-hidden="true">&gt;</span>{p.to ? <Link to={p.to}>{p.label}</Link> : p.label}</span>
        ))}
      </h1>
      <p className="muted">{level}</p>
    </div>
  )
}

// One box of a micro grid: tap to write, press and hold to mark it achieved
function MicroBox({ text, done, color, onSave, onHold }: {
  text: string; done: boolean; color: string; onSave: (t: string) => void; onHold: () => void
}) {
  const hold = useLongPress(onHold)
  const got = done && text
  return (
    <div className={`md-box md-item ${got ? 'md-done' : ''}`} style={tint(color)} {...(text ? hold : {})}>
      {got && <span className="md-got" role="img" aria-label="Achieved"><IconCheck width={12} height={12} /></span>}
      <CellText value={text} onSave={onSave} placeholder="Add" />
    </div>
  )
}

export function MandalaHome() {
  const { mandala, setGoal, mandalaSynced } = useMandala()
  const { session } = useStash()
  return (
    <div className="screen">
      <TopBar />
      <div className="screen-head md-head">
        <h1>Mandala</h1>
        <p className="muted">Your main goal in the middle, 8 sub-grids around it</p>
      </div>
      {session && !mandalaSynced && <div className="hint">Your mandala is only on this phone for now. It backs up once the database step is done.</div>}
      <div className="md-grid md-overview">
        {Array.from({ length: 9 }, (_, pos) => {
          if (pos === 4) return (
            <div key={pos} className="md-box md-center" style={tint(CENTER)}>
              <CellText value={mandala.goal} onSave={setGoal} placeholder="Your main goal" className="md-goal" />
            </div>
          )
          const i = AROUND.indexOf(pos), sub = mandala.subs[i]
          // The sub-grid fills up from the bottom as its boxes get achieved, out of all 8
          const got = sub.items.filter((x) => x.text && x.done).length
          const fill = Math.round((got / 8) * 100)
          return (
            <Link key={pos} to={`/mandala/${i}`} className={`md-box md-sub ${got === 8 ? 'md-sub-full' : ''}`}
              style={{ ...tint(COLORS[i]), '--fill': `${fill}%` } as React.CSSProperties}>
              <span className={`md-sub-title ${sub.title ? '' : 'md-empty'}`}>{sub.title || 'Sub-grid'}</span>
              <Dots of={sub.items.map((x) => x.text)} done={sub.items.map((x) => !!x.done)} />
            </Link>
          )
        })}
      </div>
      <p className="muted small tip">Tap the middle to write your main goal. Tap a sub-grid to open its macro-grid.</p>
    </div>
  )
}

// One box of a macro-grid. A plain box: tap to write. A box with a micro
// grid: tap to open it. Either way, press and hold (or right-click) to select.
function MacroBox({ item, color, onSave, onHold, to }: {
  item: Item; color: string; onSave: (t: string) => void; onHold: () => void; to: string
}) {
  const hold = useLongPress(() => { (document.activeElement as HTMLElement | null)?.blur(); onHold() })
  const got = item.done && item.text
  const mark = got ? <span className="md-got" role="img" aria-label="Achieved"><IconCheck width={12} height={12} /></span> : null
  if (item.micro) return (
    <Link to={to} className={`md-box md-sub md-has-micro ${got ? 'md-done' : ''}`} style={tint(color)} {...hold}
      aria-label={`${item.text}${got ? ', achieved' : ''}, open micro grid`}>
      {mark}
      <span className="md-sub-title">{item.text}</span>
      <Dots of={item.micro} done={item.micro.map((x, k) => !!x && !!item.microDone?.[k])} />
    </Link>
  )
  return (
    <div className={`md-box md-item ${got ? 'md-done' : ''}`} style={tint(color)} {...(item.text ? hold : {})}>
      {mark}
      <CellText value={item.text} onSave={onSave} placeholder="Add" />
    </div>
  )
}

function MacroOptions({ item, onClose, onMake, onRename, onRemove, onAchieved }: {
  item: Item; onClose: () => void; onMake: () => void; onRename: (t: string) => void; onRemove: () => void
  onAchieved: (done: boolean) => void
}) {
  const achieved = (
    <button className={`btn btn-full md-achieve ${item.done ? 'btn-ghost' : 'btn-quiet'}`} onClick={() => onAchieved(!item.done)}>
      {item.done ? 'Not achieved yet' : 'Mark as achieved'}
    </button>
  )
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    const n = filled(item.micro ?? [])
    return (
      <Sheet title="Remove this micro grid?" onClose={onClose}>
        <p className="muted">{n ? `Its ${n} ${n === 1 ? 'box goes' : 'boxes go'} too. The box itself stays. This can't be undone.` : "It's empty, so nothing else is lost. The box itself stays."}</p>
        <button className="btn btn-danger btn-full" onClick={onRemove}>Remove</button>
        <button className="btn btn-ghost btn-full" onClick={onClose}>Cancel</button>
      </Sheet>
    )
  }
  if (!item.micro) return (
    <Sheet title={item.text} onClose={onClose}>
      {achieved}
      <button className="btn btn-primary btn-full" onClick={onMake}>Make a micro grid</button>
    </Sheet>
  )
  return (
    <Sheet onClose={onClose}>
      <EditableTitle value={item.text} maxLength={80} label="Box name" onSave={(t) => t && onRename(t)} />
      {achieved}
      <ActionRow actions={[{ label: 'Remove micro grid', icon: <IconTrash />, onClick: () => setConfirming(true), danger: true }]} />
    </Sheet>
  )
}

export function MandalaMacro() {
  const { id } = useParams()
  const nav = useNavigate()
  const i = Number(id)
  const { mandala, setSubTitle, setItem, addMicro, removeMicro } = useMandala()
  const [menu, setMenu] = useState<number | null>(null)
  // Lifting the finger after a hold lands on the sheet's backdrop; don't let
  // that close the options the hold just opened
  const openedAt = useRef(0)
  const openMenu = (j: number) => { openedAt.current = Date.now(); setMenu(j) }
  const closeMenu = () => { if (Date.now() - openedAt.current > 600) setMenu(null) }
  const sub = mandala.subs[i]
  if (!sub) return <div className="screen"><p className="muted">That sub-grid isn't here.</p></div>
  const color = COLORS[i]
  return (
    <div className="screen">
      <TopBar back={() => nav('/mandala')} />
      <MdPath parts={[{ label: sub.title || 'Sub-grid' }]} level="Macro-grid" />
      <div className="md-grid md-detail">
        {Array.from({ length: 9 }, (_, pos) => {
          if (pos === 4) return (
            <div key={pos} className="md-box md-center" style={tint(color)}>
              <CellText value={sub.title} onSave={(t) => setSubTitle(i, t)} placeholder="Name this sub-grid" className="md-goal" maxLength={40} />
            </div>
          )
          const j = AROUND.indexOf(pos)
          return <MacroBox key={pos} item={sub.items[j]} color={color} to={`/mandala/${i}/${j}`}
            onSave={(t) => setItem(i, j, { text: t })} onHold={() => openMenu(j)} />
        })}
      </div>
      <p className="muted small tip">Tap a box to write in it. Press and hold a box (right-click on a computer) to mark it achieved or make it a micro grid.</p>
      {menu !== null && (
        <MacroOptions item={sub.items[menu]} onClose={closeMenu}
          onMake={() => { addMicro(i, menu); setMenu(null) }}
          onRename={(t) => setItem(i, menu, { text: t })}
          onRemove={() => { removeMicro(i, menu); setMenu(null) }}
          onAchieved={(done) => { setItem(i, menu, { done: done || undefined }); setMenu(null) }} />
      )}
    </div>
  )
}

export function MandalaMicro() {
  const { id, item } = useParams()
  const nav = useNavigate()
  const i = Number(id), j = Number(item)
  const { mandala, setItem, setMicro, setMicroDone } = useMandala()
  const [menu, setMenu] = useState<number | null>(null)
  const openedAt = useRef(0)
  const openMenu = (k: number) => { (document.activeElement as HTMLElement | null)?.blur(); openedAt.current = Date.now(); setMenu(k) }
  const closeMenu = () => { if (Date.now() - openedAt.current > 600) setMenu(null) }
  const it = mandala.subs[i]?.items[j]
  if (!it?.micro) return <div className="screen"><p className="muted">That micro grid isn't here.</p></div>
  const color = COLORS[i]
  return (
    <div className="screen">
      <TopBar back={() => nav(`/mandala/${i}`)} />
      <MdPath parts={[{ label: mandala.subs[i].title || 'Sub-grid', to: `/mandala/${i}` }, { label: it.text || 'Micro grid' }]} level="Micro grid" />
      <div className="md-grid md-detail md-micro">
        {Array.from({ length: 9 }, (_, pos) => {
          if (pos === 4) return (
            <div key={pos} className="md-box md-center" style={tint(color)}>
              <CellText value={it.text} onSave={(t) => setItem(i, j, { text: t })} placeholder="Name this box" className="md-goal" />
            </div>
          )
          const k = AROUND.indexOf(pos)
          return <MicroBox key={pos} text={it.micro![k]} done={!!it.microDone?.[k]} color={color}
            onSave={(t) => setMicro(i, j, k, t)} onHold={() => openMenu(k)} />
        })}
      </div>
      <p className="muted small tip">A micro grid breaks one box into 8 smaller steps. Press and hold a box (right-click on a computer) to mark it achieved.</p>
      {menu !== null && (
        <Sheet title={it.micro[menu]} onClose={closeMenu}>
          <button className={`btn btn-full md-achieve ${it.microDone?.[menu] ? 'btn-ghost' : 'btn-quiet'}`}
            onClick={() => { setMicroDone(i, j, menu, !it.microDone?.[menu]); setMenu(null) }}>
            {it.microDone?.[menu] ? 'Not achieved yet' : 'Mark as achieved'}
          </button>
        </Sheet>
      )}
    </div>
  )
}

// Mandala, in its own words:
// - Grid: this page, your main goal in the centre with 8 sub-grids around it
// - Macro-grid: tap a sub-grid to open its own 3x3 grid
// - Micro grid: press and hold (or right-click) a box in a macro-grid to add
//   one more grid under it
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useRef, useState } from 'react'
import { useMandala, COLORS, CENTER, AROUND, type Item } from '../lib/mandala'
import { useStash } from '../lib/store'
import { useLongPress } from '../hooks/useLongPress'
import CellText from '../components/CellText'
import Sheet from '../components/Sheet'
import ActionRow from '../components/ActionRow'
import { IconBack, IconMandala, IconOpen, IconPlus, IconTrash } from '../components/icons'

const tint = (c: string) => ({ '--tint': c } as React.CSSProperties)
const filled = (xs: string[]) => xs.filter(Boolean).length

function Dots({ of }: { of: string[] }) {
  return (
    <span className="md-dots" aria-label={`${filled(of)} of 8 filled`}>
      {of.map((x, k) => <span key={k} className={x ? 'on' : ''} />)}
    </span>
  )
}

export function MandalaHome() {
  const { mandala, setGoal, mandalaSynced } = useMandala()
  const { session } = useStash()
  return (
    <div className="screen">
      <header className="topbar"><span className="brand">studiOne</span></header>
      <div className="screen-head">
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
          return (
            <Link key={pos} to={`/mandala/${i}`} className="md-box md-sub" style={tint(COLORS[i])}>
              <span className={`md-sub-title ${sub.title ? '' : 'md-empty'}`}>{sub.title || 'Sub-grid'}</span>
              <Dots of={sub.items.map((x) => x.text)} />
            </Link>
          )
        })}
      </div>
      <p className="muted small tip">Tap the middle to write your main goal. Tap a sub-grid to open its macro-grid.</p>
    </div>
  )
}

// One box of a macro-grid. Tap to write; press and hold or right-click for
// its options (add or open a micro grid).
function MacroBox({ item, color, onSave, onHold, to }: {
  item: Item; color: string; onSave: (t: string) => void; onHold: () => void; to: string
}) {
  const hold = useLongPress(() => { (document.activeElement as HTMLElement | null)?.blur(); onHold() })
  return (
    <div className="md-box md-item" style={tint(color)} {...(item.text ? hold : {})}>
      <CellText value={item.text} onSave={onSave} placeholder="Add" />
      {item.micro && (
        <Link to={to} className="md-micro-chip" aria-label={`Open micro grid, ${filled(item.micro)} of 8 filled`}
          onClick={(e) => e.stopPropagation()}>
          <IconMandala width={12} height={12} />{filled(item.micro)}/8
        </Link>
      )}
    </div>
  )
}

function MacroOptions({ item, onClose, onAdd, onOpen, onRemove }: {
  item: Item; onClose: () => void; onAdd: () => void; onOpen: () => void; onRemove: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  if (confirming) {
    const n = filled(item.micro ?? [])
    return (
      <Sheet title="Remove this micro grid?" onClose={onClose}>
        <p className="muted">{n ? `Its ${n} ${n === 1 ? 'box goes' : 'boxes go'} too. This can't be undone.` : "It's empty, so nothing else is lost."}</p>
        <button className="btn btn-danger btn-full" onClick={onRemove}>Remove</button>
        <button className="btn btn-ghost btn-full" onClick={onClose}>Cancel</button>
      </Sheet>
    )
  }
  return (
    <Sheet title={item.text} onClose={onClose}>
      <ActionRow actions={item.micro
        ? [
          { label: 'Open micro grid', icon: <IconOpen />, onClick: onOpen },
          { label: 'Remove micro grid', icon: <IconTrash />, onClick: () => setConfirming(true), danger: true },
        ]
        : [{ label: 'Add a micro grid', icon: <IconPlus />, onClick: onAdd }]} />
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
      <header className="topbar"><button className="icon-btn back-btn" onClick={() => nav('/mandala')} aria-label="Back"><IconBack /></button></header>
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
      <p className="muted small tip">Tap a box to write in it. Press and hold a box (right-click on a computer) to add a micro grid under it.</p>
      {menu !== null && (
        <MacroOptions item={sub.items[menu]} onClose={closeMenu}
          onAdd={() => { const j = menu; addMicro(i, j); setMenu(null); nav(`/mandala/${i}/${j}`) }}
          onOpen={() => { const j = menu; setMenu(null); nav(`/mandala/${i}/${j}`) }}
          onRemove={() => { removeMicro(i, menu); setMenu(null) }} />
      )}
    </div>
  )
}

export function MandalaMicro() {
  const { id, item } = useParams()
  const nav = useNavigate()
  const i = Number(id), j = Number(item)
  const { mandala, setItem, setMicro } = useMandala()
  const it = mandala.subs[i]?.items[j]
  if (!it?.micro) return <div className="screen"><p className="muted">That micro grid isn't here.</p></div>
  const color = COLORS[i]
  return (
    <div className="screen">
      <header className="topbar">
        <button className="icon-btn back-btn" onClick={() => nav(`/mandala/${i}`)} aria-label="Back"><IconBack /></button>
        <span className="md-crumb">{mandala.subs[i].title || 'Sub-grid'}</span>
      </header>
      <div className="md-grid md-detail md-micro">
        {Array.from({ length: 9 }, (_, pos) => {
          if (pos === 4) return (
            <div key={pos} className="md-box md-center" style={tint(color)}>
              <CellText value={it.text} onSave={(t) => setItem(i, j, { text: t })} placeholder="Name this box" className="md-goal" />
            </div>
          )
          const k = AROUND.indexOf(pos)
          return (
            <div key={pos} className="md-box md-item" style={tint(color)}>
              <CellText value={it.micro![k]} onSave={(t) => setMicro(i, j, k, t)} placeholder="Add" />
            </div>
          )
        })}
      </div>
      <p className="muted small tip">A micro grid breaks one box into 8 smaller steps.</p>
    </div>
  )
}

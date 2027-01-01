// Mandala: your main goal in the centre with 8 sub-goals around it.
// Tap a sub-goal's box to open its own grid.
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState } from 'react'
import { useMandala, COLORS, CENTER, AROUND, MONTHS, monthRange, type Item } from '../lib/mandala'
import { useStash } from '../lib/store'
import CellText from '../components/CellText'
import Sheet from '../components/Sheet'
import { IconBack, IconCalendar } from '../components/icons'

const tint = (c: string) => ({ '--tint': c } as React.CSSProperties)

export function MandalaHome() {
  const { mandala, setGoal, mandalaSynced } = useMandala()
  const { session } = useStash()
  const cells = Array.from({ length: 9 }, (_, pos) => {
    if (pos === 4) return (
      <div key={pos} className="md-box md-center" style={tint(CENTER)}>
        <CellText value={mandala.goal} onSave={setGoal} placeholder="Your main goal" className="md-goal" />
      </div>
    )
    const i = AROUND.indexOf(pos), sub = mandala.subs[i], filled = sub.items.filter((x) => x.text).length
    return (
      <Link key={pos} to={`/mandala/${i}`} className="md-box md-sub" style={tint(COLORS[i])}>
        <span className={`md-sub-title ${sub.title ? '' : 'md-empty'}`}>{sub.title || 'Sub-goal'}</span>
        <span className="md-dots" aria-label={`${filled} of 8 items`}>
          {sub.items.map((x, k) => <span key={k} className={x.text ? 'on' : ''} />)}
        </span>
      </Link>
    )
  })
  return (
    <div className="screen">
      <header className="topbar"><span className="brand">studiOne</span></header>
      <div className="screen-head">
        <h1>Mandala</h1>
        <p className="muted">Your main goal in the middle, 8 sub-goals around it</p>
      </div>
      {session && !mandalaSynced && <div className="hint">Your mandala is only on this phone for now. It backs up once the database step is done.</div>}
      <div className="md-grid md-overview">{cells}</div>
      <p className="muted small tip">Tap the middle to write your main goal. Tap a box around it to open that sub-goal.</p>
    </div>
  )
}

function WhenSheet({ item, onSave, onClose }: { item: Item; onSave: (from?: number, to?: number) => void; onClose: () => void }) {
  const [from, setFrom] = useState(item.from)
  const [to, setTo] = useState(item.to ?? item.from)
  // First tap picks the start month, the second the end month
  const pick = (m: number) => {
    if (!from || (from && to && from !== to) || m < from) { setFrom(m); setTo(m) }
    else setTo(m)
  }
  const inRange = (m: number) => !!from && m >= from && m <= (to ?? from)
  return (
    <Sheet title={item.text || 'When'} onClose={onClose}>
      <p className="muted small">Tap the first month, then the last. Tap one month twice for just that month.</p>
      <div className="md-months">
        {MONTHS.map((n, k) => (
          <button key={n} type="button" className={`chip ${inRange(k + 1) ? 'chip-on' : ''}`} onClick={() => pick(k + 1)}>{n}</button>
        ))}
      </div>
      <button className="btn btn-primary btn-full" disabled={!from} onClick={() => onSave(from, to)}>Save</button>
      {item.from && <button className="btn btn-ghost btn-full" onClick={() => onSave(undefined, undefined)}>No months</button>}
    </Sheet>
  )
}

export function MandalaSub() {
  const { id } = useParams()
  const nav = useNavigate()
  const i = Number(id)
  const { mandala, setSubTitle, setItem } = useMandala()
  const [when, setWhen] = useState<number | null>(null)
  const sub = mandala.subs[i]
  if (!sub || Number.isNaN(i)) return <div className="screen"><p className="muted">That sub-goal isn't here.</p></div>
  const color = COLORS[i]
  const now = new Date().getMonth() + 1
  const planned = sub.items.map((it, j) => ({ it, j })).filter((x) => x.it.text && x.it.from)

  return (
    <div className="screen">
      <header className="topbar"><button className="icon-btn back-btn" onClick={() => nav('/mandala')} aria-label="Back"><IconBack /></button></header>
      <div className="md-sub-layout">
        <div>
          <div className="md-grid md-detail">
            {Array.from({ length: 9 }, (_, pos) => {
              if (pos === 4) return (
                <div key={pos} className="md-box md-center" style={tint(color)}>
                  <CellText value={sub.title} onSave={(t) => setSubTitle(i, t)} placeholder="Name this sub-goal" className="md-goal" maxLength={40} />
                </div>
              )
              const j = AROUND.indexOf(pos), it = sub.items[j]
              return (
                <div key={pos} className="md-box md-item" style={tint(color)}>
                  <CellText value={it.text} onSave={(t) => setItem(i, j, { text: t })} placeholder="Add" />
                  {it.text && (
                    <button type="button" className={`md-when ${it.from ? 'md-when-on' : ''}`} onClick={() => setWhen(j)}
                      aria-label={it.from ? `When: ${monthRange(it)}` : 'Add months'}>
                      {it.from ? monthRange(it) : <IconCalendar width={14} height={14} />}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          <p className="muted small tip">Tap a box to write in it. The calendar on a box sets the months it's for, if you want.</p>
        </div>

        <section className="md-year" aria-label="Your year">
          <div className="md-year-head">
            <span>{new Date().getFullYear()}</span>
          </div>
          <div className="md-months-row">{MONTHS.map((m, k) => <span key={m} className={k + 1 === now ? 'md-now' : ''}>{m[0]}</span>)}</div>
          {planned.length === 0
            ? <p className="muted small">Items with months show here across the year.</p>
            : planned.map(({ it, j }) => (
              <button key={j} type="button" className="md-year-row" onClick={() => setWhen(j)}>
                <span className="md-year-name">{it.text}</span>
                <span className="md-year-track">
                  <span className="md-year-now" style={{ left: `${((now - 0.5) / 12) * 100}%` }} />
                  <span className="md-year-bar" style={{ ...tint(color), left: `${((it.from! - 1) / 12) * 100}%`, width: `${(((it.to ?? it.from!) - it.from! + 1) / 12) * 100}%` }} />
                </span>
              </button>
            ))}
        </section>
      </div>

      {when !== null && (
        <WhenSheet item={sub.items[when]} onClose={() => setWhen(null)}
          onSave={(from, to) => { setItem(i, when, { from, to }); setWhen(null) }} />
      )}
    </div>
  )
}

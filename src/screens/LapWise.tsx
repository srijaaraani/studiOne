// Lap-wise: how one lap has gone so far. Reached from the Lap-wise tab's
// search or from "View lap progress" on a lap's edit sheet; both open this
// same page. High level only: days you showed up, streaks, and for a target
// lap one line per target it has had.
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLaps, lapStats, endOf } from '../lib/laps'
import { today, short, daysBetween, YEAR_END } from '../lib/days'
import { IconBack, IconFlame } from '../components/icons'

const num = (n: number) => n.toLocaleString('en-US')

export default function LapWise() {
  const { id } = useParams()
  const nav = useNavigate()
  const { laps } = useLaps()
  const day = today()
  const lap = laps.find((l) => l.id === id)
  // Tap a target to see, of the days you showed up, how many hit it.
  // It closes by itself after 3 seconds, so it's a glance, not a dwell.
  const [open, setOpen] = useState<string | null>(null)
  useEffect(() => {
    if (!open) return
    const t = window.setTimeout(() => setOpen(null), 3000)
    return () => window.clearTimeout(t)
  }, [open])
  const back = () => (window.history.length > 1 ? nav(-1) : nav('/laps'))
  if (!lap) return (
    <div className="screen">
      <header className="topbar"><button className="icon-btn back-btn" onClick={() => nav('/laps')} aria-label="Back"><IconBack /></button></header>
      <p className="muted">That lap isn't here any more.</p>
    </div>
  )
  const s = lapStats(lap, day)
  const unit = lap.unit ? ` ${lap.unit}` : ''
  const ended = endOf(lap) < day
  const runs = !s.started ? `Starts ${short(lap.start)}`
    : `Started ${short(lap.start)} · day ${daysBetween(lap.start, ended ? endOf(lap) : day) + 1}`
  const ends = ended ? `Ended ${short(endOf(lap))}` : lap.end ? `Ends ${short(lap.end)}` : `Keeps running to ${short(YEAR_END)}`

  return (
    <div className="screen">
      <header className="topbar"><button className="icon-btn back-btn" onClick={back} aria-label="Back"><IconBack /></button></header>
      <div className="screen-head">
        <p className="label lw-kicker">Lap-wise</p>
        <h1>{lap.title}</h1>
        <p className="muted">{runs}</p>
      </div>

      <div className="lw-card">
        <div className="lw-big">
          <span className="lw-count">{s.marked}<span>/{s.days}</span></span>
          <span className="muted">{lap.kind === 'check' ? 'days done' : 'days you showed up'}</span>
        </div>
        <div className="lw-streaks">
          <span><IconFlame width={14} height={14} /> {s.current} <span className="muted">{s.current === 1 ? 'day now' : 'days now'}</span></span>
          <span>{s.best} <span className="muted">best run</span></span>
        </div>
      </div>

      {lap.kind === 'target' && s.spans.length > 0 && (
        <>
          <p className="label">{s.spans.length > 1 ? 'Targets so far' : 'Target'}</p>
          <div className="lw-list">
            {s.spans.map((t) => (
              <div key={t.from} className="lw-span">
                <button type="button" className="lw-row" onClick={() => setOpen(open === t.from ? null : t.from)}
                  aria-expanded={open === t.from}>
                  <span className="lw-row-main">
                    <span className="lw-row-title">{num(t.target)}{unit}</span>
                    <span className="muted small">{t.to ? `${short(t.from)} to ${short(t.to)}` : `From ${short(t.from)}`}</span>
                  </span>
                  <span className="lw-row-count">{t.marked}/{t.days} <span className="muted small">days</span></span>
                </button>
                {open === t.from && (
                  <div className="lw-tags" role="status">
                    <span className="lw-tag lw-tag-hit">Hit {t.hit}/{t.marked}</span>
                    <span className="lw-tag lw-tag-miss">Not hit {t.marked - t.hit}/{t.marked}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <p className="muted small tip">{ends}.{lap.kind === 'target' ? ' Any day you marked counts here, even if the target wasn\'t hit.' : ''}</p>
    </div>
  )
}

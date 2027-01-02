// Home: a bento dashboard. One look at today: the laps left to tick, your
// progress, your Mandala and your Stash. The board fills the screen and ends
// above the bottom bar; with a long Laps list it grows and the page scrolls.
import { Link } from 'react-router-dom'
import { useLaps, isOn, isDone } from '../lib/laps'
import { useStash } from '../lib/store'
import { useMandala, COLORS, CENTER, AROUND } from '../lib/mandala'
import { long } from '../lib/days'
import LapRow from '../components/LapRow'
import LapProgress from '../components/LapProgress'
import TopBar from '../components/TopBar'
import { useWide } from '../hooks/useWide'
import { useLapTap } from './Laps'

export default function Dashboard() {
  const { laps } = useLaps()
  const { groups, links } = useStash()
  const { mandala } = useMandala()
  const { tap, sheet, day } = useLapTap()
  const on = laps.filter((l) => isOn(l, day))
  const done = on.filter((l) => isDone(l, day)).length
  // Only what's left to do today: up to 8 on a laptop (2 per row), 6 on a
  // phone. The Laps tile grows to fit them, so it never scrolls inside.
  const wide = useWide()
  const left = on.filter((l) => !isDone(l, day))
  const shown = left.slice(0, wide ? 8 : 6)
  const count = (l: number) => `${l} ${l === 1 ? 'link' : 'links'}`

  return (
    <div className="screen screen-bento">
      <TopBar />
      <div className="screen-head">
        <h1>Today</h1>
        <p className="muted">{long(day)}</p>
      </div>

      <div className="bento-wrap"><div className="bento">
        <section className="dash-card bento-tile bento-laps">
          <div className="dash-head">
            <span>Laps</span>
            <span className="muted small">{on.length ? `${done} of ${on.length} done` : ''}</span>
          </div>
          <div className="bento-laps-list">
            {shown.length > 0
              ? <div className="lap-list dash-laps">{shown.map((l) => <LapRow key={l.id} lap={l} day={day} onTap={() => tap(l)} />)}</div>
              : <p className="muted small dash-empty">
                  {on.length ? 'All done for today. Nice work.' : laps.length ? 'Nothing running today.' : 'Add your first lap, a habit you want to build.'}
                </p>}
          </div>
          <div className="bento-laps-foot">
            <span className="muted small">{left.length > shown.length ? `${left.length - shown.length} more in Laps` : ''}</span>
            <Link to="/laps" className="bento-cta">Go to Laps</Link>
          </div>
        </section>

        <section className="dash-card bento-tile bento-stash">
          <Link to="/stash" className="dash-head bento-link">
            <span>Stash</span>
            <span className="muted small">{count(links.length)}</span>
          </Link>
          <div className="bento-scroll bento-groups">
            {groups.length === 0 && <p className="muted small">Share a link to studiOne and it lands here.</p>}
            {groups.map((g) => (
              <Link key={g.id} to={`/g/${g.id}`} className="bento-group">
                <span className="bento-group-name">{g.name}</span>
                <span className="muted small">{links.filter((l) => l.groupId === g.id).length}</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="bento-tile bento-progress">
          {laps.length > 0
            ? <LapProgress laps={laps} day={day} />
            : <div className="dash-card bento-fill"><span className="dash-head">Progress</span><p className="muted small">Shows up once you add a lap.</p></div>}
        </div>

        <Link to="/mandala" className="dash-card bento-tile bento-mandala">
          <span className="dash-head">Mandala</span>
          <div className="bento-md">
            <span className="bento-md-grid" aria-hidden="true">
              {Array.from({ length: 9 }, (_, pos) => {
                if (pos === 4) return <span key={pos} className="bento-md-cell bento-md-center" style={{ '--tint': CENTER } as React.CSSProperties} />
                const sub = mandala.subs[AROUND.indexOf(pos)]
                const got = sub.items.filter((x) => x.text && x.done).length
                return <span key={pos} className="bento-md-cell"
                  style={{ '--tint': COLORS[AROUND.indexOf(pos)], '--fill': `${Math.round((got / 8) * 100)}%` } as React.CSSProperties} />
              })}
            </span>
            <span className={`bento-md-goal ${mandala.goal ? '' : 'muted'}`}>{mandala.goal || 'Set your main goal'}</span>
          </div>
        </Link>

      </div></div>
      {sheet}
    </div>
  )
}

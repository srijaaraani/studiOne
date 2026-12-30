// Home: a simple look at today. Today's laps to tick off, and your Stash.
import { Link } from 'react-router-dom'
import { useLaps, isOn, isDone } from '../lib/laps'
import { useStash } from '../lib/store'
import { long } from '../lib/days'
import { syncEnabled } from '../lib/config'
import LapRow from '../components/LapRow'
import { useLapTap } from './Laps'

export default function Dashboard({ onAccount }: { onAccount: () => void }) {
  const { laps } = useLaps()
  const { groups, links, session, syncState } = useStash()
  const { tap, sheet, day } = useLapTap()
  const on = laps.filter((l) => isOn(l, day))
  const done = on.filter((l) => isDone(l, day)).length

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">studiOne</span>
        {syncEnabled && (
          <button className={`account-btn ${session ? '' : 'account-btn-out'}`} onClick={onAccount} aria-label={session ? 'Your account' : 'Sign in'}>
            {session ? <><span className={`sync-dot sync-${syncState}`} />{(session.user.email ?? '?')[0].toUpperCase()}</> : 'Sign in'}
          </button>
        )}
      </header>
      <div className="screen-head">
        <h1>Today</h1>
        <p className="muted">{long(day)}</p>
      </div>

      <div className="dash-grid">
      <section className="dash-card">
        <Link to="/laps" className="dash-head">
          <span>Laps</span>
          <span className="muted small">{on.length ? `${done} of ${on.length} done` : 'Open'}</span>
        </Link>
        {on.length > 0
          ? <div className="lap-list">{on.map((l) => <LapRow key={l.id} lap={l} day={day} onTap={() => tap(l)} />)}</div>
          : <Link to="/laps" className="muted small dash-empty">{laps.length ? 'Nothing running today.' : 'Add your first lap, a habit you want to build.'}</Link>}
      </section>

      <Link to="/stash" className="dash-card dash-head dash-link">
        <span>Stash</span>
        <span className="muted small">{links.length} {links.length === 1 ? 'link' : 'links'} in {groups.length} {groups.length === 1 ? 'group' : 'groups'}</span>
      </Link>
      </div>
      {sheet}
    </div>
  )
}

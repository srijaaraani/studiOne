// Home: a simple look at today. Today's laps to tick off, and your Stash.
import { Link } from 'react-router-dom'
import { useLaps, isOn, isDone } from '../lib/laps'
import { useStash } from '../lib/store'
import { long } from '../lib/days'
import { syncEnabled } from '../lib/config'
import LapRow from '../components/LapRow'
import { IconBack, IconMoon, IconSun } from '../components/icons'
import { useTheme } from '../lib/theme'
import { useWide } from '../hooks/useWide'
import { useLapTap } from './Laps'

export default function Dashboard({ onAccount }: { onAccount: () => void }) {
  const { laps } = useLaps()
  const { groups, links, session, syncState } = useStash()
  const { tap, sheet, day } = useLapTap()
  const { theme, toggle } = useTheme()
  const on = laps.filter((l) => isOn(l, day))
  const done = on.filter((l) => isDone(l, day)).length
  // Home shows only what's left to do today: 6 on a laptop (a neat 2 by 3
  // grid), 3 on a phone so the stack stays short
  const wide = useWide()
  const left = on.filter((l) => !isDone(l, day))
  const shown = left.slice(0, wide ? 6 : 3)

  return (
    <div className="screen">
      <header className="topbar">
        <span className="brand">studiOne</span>
        <div className="top-right">
          <button className="theme-btn" onClick={toggle} aria-label={theme === 'light' ? 'Switch to dark' : 'Switch to light'}>
            {theme === 'light' ? <IconMoon width={19} height={19} /> : <IconSun width={19} height={19} />}
          </button>
          {syncEnabled && (
            <button className={`account-btn ${session ? '' : 'account-btn-out'}`} onClick={onAccount} aria-label={session ? 'Your account' : 'Sign in'}>
              {session ? <><span className={`sync-dot sync-${syncState}`} />{(session.user.email ?? '?')[0].toUpperCase()}</> : 'Sign in'}
            </button>
          )}
        </div>
      </header>
      <div className="screen-head">
        <h1>Today</h1>
        <p className="muted">{long(day)}</p>
      </div>

      <div className="dash-grid">
      <div className="dash-col">
      <section className="dash-card">
        <div className="dash-head">
          <span>Laps</span>
          <span className="muted small">{on.length ? `${done} of ${on.length} done` : ''}</span>
        </div>
        {shown.length > 0
          ? <div className="lap-list dash-laps">{shown.map((l) => <LapRow key={l.id} lap={l} day={day} onTap={() => tap(l)} />)}</div>
          : <p className="muted small dash-empty">
              {on.length ? 'All done for today. Nice work.' : laps.length ? 'Nothing running today.' : 'Add your first lap, a habit you want to build.'}
            </p>}
        {left.length > shown.length && <p className="muted small dash-more">{left.length - shown.length} more in Laps</p>}
      </section>
      <Link to="/laps" className="dash-card dash-head dash-link dash-go">
        <span>Go to Laps</span>
        <IconBack className="dash-arrow" width={20} height={20} />
      </Link>
      </div>

      <Link to="/stash" className="dash-card dash-head dash-link dash-white">
        <span>Stash</span>
        <span className="muted small">{links.length} {links.length === 1 ? 'link' : 'links'} in {groups.length} {groups.length === 1 ? 'group' : 'groups'}</span>
      </Link>
      </div>
      {sheet}
    </div>
  )
}

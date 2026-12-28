// The floating bar at the bottom: Home, Stash and Laps.
// The open tab sits in a white circle.
import { NavLink } from 'react-router-dom'
import { IconHome, IconLaps, IconStash } from './icons'

const tabs = [
  { to: '/', label: 'Home', icon: <IconHome /> },
  { to: '/stash', label: 'Stash', icon: <IconStash /> },
  { to: '/laps', label: 'Laps', icon: <IconLaps /> },
]

export default function NavBar() {
  return (
    <nav className="navbar" aria-label="Sections">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end className={({ isActive }) => `nav-tab ${isActive ? 'nav-on' : ''}`} aria-label={t.label}>
          {t.icon}
          <span className="nav-label">{t.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

// The bar across the top of every page: the name on the left, the page
// pills in the middle, and the account buttons on the right.
// Log in and Sign up are placeholders until we add accounts later.
import { Link, NavLink } from 'react-router-dom'

export default function Header() {
  return (
    <header className="header">
      <Link to="/" className="logo">studiOne</Link>
      <nav className="pill-nav" aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/stash">Stash</NavLink>
      </nav>
      <div className="header-actions">
        <Link to="/login" className="text-link">Log in</Link>
        <Link to="/signup" className="button">Sign up</Link>
      </div>
    </header>
  )
}

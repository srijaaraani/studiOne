// The bar across the top of every page: the name on the left, buttons on the right.
// Sign up and Log in are placeholders until we add accounts later.
import { Link } from 'react-router-dom'

export default function Header() {
  return (
    <header className="header">
      <Link to="/" className="logo">studiOne</Link>
      <nav className="header-actions">
        <Link to="/stash" className="link">Stash</Link>
        <Link to="/login" className="button button-ghost">Log in</Link>
        <Link to="/signup" className="button">Sign up</Link>
      </nav>
    </header>
  )
}

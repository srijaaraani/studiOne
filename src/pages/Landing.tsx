// The landing page: the first thing people see at the home address.
import { Link } from 'react-router-dom'

// The sections studiOne will have. Only Stash has a page so far.
// Change the words here and the cards on the page change with them.
const sections = [
  { name: 'Stash', blurb: 'Links you saved to come back to, grouped into folders.', path: '/stash', ready: true },
  { name: 'Goals', blurb: 'Things you want to work toward, one small step at a time.', path: '/goals', ready: false },
  { name: 'Brainstorm', blurb: 'Loose ideas, half thoughts and everything in between.', path: '/brainstorm', ready: false },
  { name: 'Projects', blurb: 'The things you are making, all in one place.', path: '/projects', ready: false },
]

export default function Landing() {
  return (
    <>
      <section className="hero">
        <h1>A calm place for everything you want to come back to.</h1>
        <p className="lead">
          Save ideas, links, goals and projects in one visual space, and pick them up whenever you're ready.
        </p>
        <div className="hero-actions">
          <Link to="/stash" className="button">Open my stash</Link>
          <Link to="/signup" className="button button-ghost">Get started</Link>
        </div>
      </section>

      <section className="sections">
        <h2>What's inside</h2>
        <div className="card-grid">
          {sections.map((s) => (
            <Link key={s.name} to={s.path} className="card">
              <h3>{s.name}</h3>
              <p>{s.blurb}</p>
              <span className="tag">{s.ready ? 'Open' : 'Coming soon'}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}

// The landing page: the first thing people see at the home address.
// One big rounded panel: the welcome on one side, the section cards on the other.
// The card column scrolls on its own (sideways on phones).
import { Link } from 'react-router-dom'
import { sections } from '../data/sections'
import Starburst from '../components/Starburst'

export default function Landing() {
  return (
    <div className="panel panel-landing">
      <section className="panel-main">
        <p className="label">Your personal studio</p>
        <h1 className="display">studiOne</h1>
        <p className="lead">A calm place for everything you want to come back to.</p>
        <div className="tags">
          {sections.map((s) => (
            <span key={s.name} className="tag">{s.label}</span>
          ))}
        </div>
        <div className="actions">
          <Link to="/stash" className="button">Open my stash</Link>
          <Link to="/signup" className="button button-ghost">Get started</Link>
        </div>
        <div className="panel-foot">
          <Starburst />
          <p>Ideas, links, goals and projects, kept neat and easy to find.</p>
        </div>
      </section>

      <section className="panel-cards" aria-label="Sections">
        {sections.map((s) => (
          <Link key={s.name} to={s.path} className={`section-card tone-${s.tone}`}>
            <div className="section-card-top">
              <div>
                <h2>{s.name}</h2>
                <p className="label">{s.label}</p>
              </div>
              <span className="badge">{s.ready ? 'Open' : 'Soon'}</span>
            </div>
            <p className="section-card-blurb">{s.blurb}</p>
            <span className="pill-more">
              {s.ready ? 'Open' : 'Coming soon'} <span className="plus">+</span>
            </span>
          </Link>
        ))}
      </section>
    </div>
  )
}

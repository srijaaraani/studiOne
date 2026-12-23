// Shown for any page we haven't built yet, like Log in or Goals.
import { Link } from 'react-router-dom'

export default function ComingSoon() {
  return (
    <section className="page">
      <h1>Coming soon</h1>
      <p className="lead">This part of studiOne isn't built yet.</p>
      <Link to="/" className="button">Back home</Link>
    </section>
  )
}

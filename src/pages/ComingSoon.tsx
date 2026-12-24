// Shown for any page we haven't built yet, like Log in or Goals.
import { Link } from 'react-router-dom'
import Starburst from '../components/Starburst'

export default function ComingSoon() {
  return (
    <div className="panel panel-page panel-center">
      <Starburst />
      <h1 className="display display-sm">Coming soon</h1>
      <p className="lead">This part of studiOne isn't built yet.</p>
      <Link to="/" className="button">Back home</Link>
    </div>
  )
}

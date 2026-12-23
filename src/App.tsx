// The map of the site: which page shows at which address.
// To add a new section later, make a file in src/pages and add one <Route> here.
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Landing from './pages/Landing'
import Stash from './pages/Stash'
import ComingSoon from './pages/ComingSoon'

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/stash" element={<Stash />} />
          {/* Any address we haven't built yet lands here */}
          <Route path="*" element={<ComingSoon />} />
        </Routes>
      </main>
    </>
  )
}

// Shows "New changes added" once, the first time the app opens a newer
// version of its screens from Vercel. It never shows when the phone is
// offline and the app falls back to the screens built into it.
import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Preferences } from '@capacitor/preferences'
import Sheet from './Sheet'
import { whatsNew } from '../lib/whatsNew'

const KEY = 'seen-build'

export default function UpdatedNote({ hidden }: { hidden: boolean }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    // Only in the phone app, and only when the screens came from Vercel
    // (the built-in offline screens load from "localhost")
    if (!Capacitor.isNativePlatform() || window.location.hostname === 'localhost') return
    Preferences.get({ key: KEY }).then(({ value }) => {
      if (value === __BUILD_ID__) return
      Preferences.set({ key: KEY, value: __BUILD_ID__ })
      setShow(true)
    }).catch(() => {})
  }, [])

  if (!show || hidden) return null
  return (
    <Sheet title="New changes added" onClose={() => setShow(false)}>
      <p className="muted small">studiOne just updated to the latest version.</p>
      <ul className="news">
        {whatsNew.map((n) => <li key={n}>{n}</li>)}
      </ul>
      <button className="btn btn-primary btn-full" onClick={() => setShow(false)}>Got it</button>
    </Sheet>
  )
}

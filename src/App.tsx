// The app's frame: which screen shows, the save sheet, little toasts,
// and listening for links shared from other apps.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import { StashProvider, useStash } from './lib/store'
import { ShareIn, type SharedData } from './lib/shareIn'
import { fetchPreview } from './lib/links'
import Home from './screens/Home'
import GroupScreen from './screens/GroupScreen'
import SaveSheet from './components/SaveSheet'
import AccountSheet from './components/AccountSheet'

type SaveState = { shared?: SharedData; fromShare: boolean } | null

function Shell() {
  const nav = useNavigate()
  const { ready, links, updateLink } = useStash()
  const [save, setSave] = useState<SaveState>(null)
  const [account, setAccount] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2000)
  }, [])

  // Links shared from other apps (only inside the Android app)
  useEffect(() => {
    if (!ready || !Capacitor.isNativePlatform()) return
    const open = (d: SharedData) => { if (d?.text) setSave({ shared: d, fromShare: true }) }
    ShareIn.getShared().then(open).catch(() => {})
    const sub = ShareIn.addListener('shared', open)
    return () => { sub.then((s) => s.remove()) }
  }, [ready])

  // On a computer: links shared to the installed studiOne app (Windows share menu)
  // arrive in the address, like /?share_url=...
  useEffect(() => {
    if (!ready || Capacitor.isNativePlatform()) return
    const q = new URLSearchParams(window.location.search)
    const text = [q.get('share_url'), q.get('share_text')].filter(Boolean).join(' ')
    if (!text) return
    setSave({ shared: { text, subject: q.get('share_title') ?? undefined }, fromShare: false })
    window.history.replaceState(null, '', window.location.pathname + window.location.hash)
  }, [ready])

  // Android back button: close the sheet, go back, or leave the app
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (save) setSave(null)
      else if (account) setAccount(false)
      else if (canGoBack) nav(-1)
      else CapApp.exitApp()
    })
    return () => { sub.then((s) => s.remove()) }
  }, [save, account, nav])

  // Try again for thumbnails that never loaded (for example, saved while offline)
  useEffect(() => {
    if (!ready) return
    links.filter((l) => !l.previewTried).slice(0, 5).forEach((l) => {
      updateLink(l.id, { previewTried: true })
      fetchPreview(l.url).then((p) => updateLink(l.id, { image: l.image || p.image, title: l.title || p.title }))
    })
  }, [ready, links, updateLink])

  function onSaved(groupName: string) {
    const fromShare = save?.fromShare
    setSave(null)
    toast(`Saved to ${groupName}`)
    // After saving from another app, hop back to that app
    if (fromShare) window.setTimeout(() => ShareIn.finish().catch(() => {}), 900)
  }

  const add = () => setSave({ fromShare: false })

  if (!ready) return <div className="screen" />

  return (
    <>
      <Routes>
        <Route path="/" element={<Home onAdd={add} onAccount={() => setAccount(true)} />} />
        <Route path="/g/:id" element={<GroupScreen onAdd={add} toast={toast} />} />
        <Route path="*" element={<Home onAdd={add} onAccount={() => setAccount(true)} />} />
      </Routes>
      {save && (
        <SaveSheet
          sharedText={save.shared?.text}
          subject={save.shared?.subject}
          onClose={() => setSave(null)}
          onSaved={onSaved}
        />
      )}
      {account && <AccountSheet onClose={() => setAccount(false)} toast={toast} />}
      <div className={`toast ${toastMsg ? 'toast-on' : ''}`} role="status">{toastMsg}</div>
    </>
  )
}

export default function App() {
  return (
    <StashProvider>
      <Shell />
    </StashProvider>
  )
}

// The app's frame: which screen shows, the save sheet, little toasts,
// and listening for links shared from other apps.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { Capacitor } from '@capacitor/core'
import { AccountContext } from './lib/account'
import { currentTheme, setBarIcons } from './lib/theme'
import { App as CapApp } from '@capacitor/app'
import { StashProvider, useStash } from './lib/store'
import { ShareIn, type SharedData } from './lib/shareIn'
import { fetchPreview } from './lib/links'
import Home from './screens/Home'
import Dashboard from './screens/Dashboard'
import LapsScreen from './screens/Laps'
import LapWise from './screens/LapWise'
import NavBar from './components/NavBar'
import { LapsProvider } from './lib/laps'
import { MandalaProvider } from './lib/mandala'
import { MandalaHome, MandalaMacro, MandalaMicro } from './screens/MandalaScreen'
import GroupScreen from './screens/GroupScreen'
import SaveSheet from './components/SaveSheet'
import AccountSheet from './components/AccountSheet'
import UpdatedNote from './components/UpdatedNote'
import SignupPrompt, { FIRST_PROMPT_AT, SECOND_PROMPT_AFTER } from './components/SignupPrompt'
import { Preferences } from '@capacitor/preferences'
import { syncEnabled } from './lib/config'

type SaveState = { shared?: SharedData; fromShare: boolean } | null

function Shell() {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const { ready, links, updateLink, session } = useStash()
  const [save, setSave] = useState<SaveState>(null)
  const [account, setAccount] = useState<false | 'signin' | 'signup'>(false)
  const [prompt, setPrompt] = useState(false)
  const promptsShown = useRef<number[] | null>(null)   // link counts when the prompt was shown

  // Remember when the sign-up prompt was shown, across app restarts
  useEffect(() => {
    Preferences.get({ key: 'signup-prompt' })
      .then(({ value }) => { promptsShown.current = value ? (JSON.parse(value) as number[]) : [] })
      .catch(() => { promptsShown.current = [] })
  }, [])

  // Lazy registration: offer an account at 3 links, once more ~10 links later
  useEffect(() => {
    const shown = promptsShown.current
    if (!ready || !syncEnabled || session || !shown || save || account) return
    const n = links.length
    const due = shown.length === 0 ? n >= FIRST_PROMPT_AT : shown.length === 1 && n >= shown[0] + SECOND_PROMPT_AFTER
    if (!due) return
    promptsShown.current = [...shown, n]
    Preferences.set({ key: 'signup-prompt', value: JSON.stringify(promptsShown.current) })
    setPrompt(true)
  }, [ready, session, links.length, save, account])
  const [toastMsg, setToastMsg] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    window.clearTimeout(toastTimer.current)
    // Longer messages (like why a picture couldn't be used) stay up longer
    toastTimer.current = window.setTimeout(() => setToastMsg(''), msg.length > 40 ? 6000 : 2000)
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

  // Keyboard: Shift+S Stash, Shift+L Laps, Shift+M Mandala (not while typing
  // or while a sheet is open)
  useEffect(() => {
    const keys: Record<string, string> = { KeyS: '/stash', KeyL: '/laps', KeyM: '/mandala' }
    const onKey = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const to = keys[e.code]
      if (!to) return
      const t = e.target as HTMLElement | null
      if (t && (t.closest('input, textarea, select, [contenteditable="true"]'))) return
      if (document.querySelector('.sheet')) return
      e.preventDefault()
      nav(to)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [nav])

  // Status bar icons to match light or dark
  useEffect(() => { setBarIcons(currentTheme()) }, [])

  // Android back button: close the sheet, go back, or leave the app
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (save) setSave(null)
      else if (account) setAccount(false)
      else if (prompt) setPrompt(false)
      else if (canGoBack) nav(-1)
      else CapApp.exitApp()
    })
    return () => { sub.then((s) => s.remove()) }
  }, [save, account, prompt, nav])

  // Try again for thumbnails that never loaded (for example, saved while offline)
  useEffect(() => {
    if (!ready) return
    links.filter((l) => !l.previewTried).slice(0, 5).forEach((l) => {
      updateLink(l.id, { previewTried: true })
      fetchPreview(l.url).then((p) => updateLink(l.id, { image: l.image || p.image, title: l.title || p.title }))
    })
  }, [ready, links, updateLink])

  // After saving, studiOne stays open (you asked for that), showing the toast
  function onSaved(groupName: string) {
    setSave(null)
    toast(`Saved to ${groupName}`)
  }

  const add = () => setSave({ fromShare: false })
  const openAccount = useCallback(() => setAccount('signin'), [])

  if (!ready) return <div className="screen" />

  return (
    <AccountContext.Provider value={openAccount}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/stash" element={<Home onAdd={add} onAccount={() => setAccount('signin')} toast={toast} />} />
        <Route path="/laps" element={<LapsScreen toast={toast} />} />
        <Route path="/laps/:id" element={<LapWise />} />
        <Route path="/mandala" element={<MandalaHome />} />
        <Route path="/mandala/:id" element={<MandalaMacro />} />
        <Route path="/mandala/:id/:item" element={<MandalaMicro />} />
        <Route path="/g/:id" element={<GroupScreen onAdd={add} toast={toast} />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
      {!pathname.startsWith('/g/') && !pathname.startsWith('/mandala/') && !pathname.startsWith('/laps/') && <NavBar />}
      {save && (
        <SaveSheet
          sharedText={save.shared?.text}
          subject={save.shared?.subject}
          onClose={() => setSave(null)}
          onSaved={onSaved}
        />
      )}
      <UpdatedNote hidden={!!save || prompt || !!account} />
      {prompt && !save && (
        <SignupPrompt count={links.length}
          onCreate={() => { setPrompt(false); setAccount('signup') }}
          onLater={() => setPrompt(false)} />
      )}
      {account && <AccountSheet startWith={account} onClose={() => setAccount(false)} toast={toast} />}
      <div className={`toast ${toastMsg ? 'toast-on' : ''}`} role="status">{toastMsg}</div>
    </AccountContext.Provider>
  )
}

export default function App() {
  return (
    <StashProvider>
      <LapsProvider>
        <MandalaProvider>
          <Shell />
        </MandalaProvider>
      </LapsProvider>
    </StashProvider>
  )
}

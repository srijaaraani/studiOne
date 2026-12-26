// Sign in with email and password, see backup status, sync by hand or sign out.
// The sign-in method can change later (for example to emailed codes): your
// links belong to your account id, not to the way you sign in.
import { useState } from 'react'
import Sheet from './Sheet'
import { useStash } from '../lib/store'
import { supabase } from '../lib/supabase'

function ago(ms?: number) {
  if (!ms) return 'not yet'
  const s = Math.round((Date.now() - ms) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`
}

export default function AccountSheet({ onClose, toast, startWith = 'signin' }: { onClose: () => void; toast: (m: string) => void; startWith?: 'signin' | 'signup' }) {
  const { session, syncState, lastSynced, syncNow, signOut, links } = useStash()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'signin' | 'signup'>(startWith)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmOut, setConfirmOut] = useState(false)

  if (!supabase) {
    return (
      <Sheet title="Backup" onClose={onClose}>
        <p className="muted">Backup isn't set up yet.</p>
      </Sheet>
    )
  }

  async function submit() {
    setBusy(true); setError('')
    const creds = { email: email.trim(), password }
    const { data, error } = mode === 'signin'
      ? await supabase!.auth.signInWithPassword(creds)
      : await supabase!.auth.signUp({ ...creds, options: { emailRedirectTo: 'https://studio-won.vercel.app' } })
    setBusy(false)
    if (error) {
      setError(error.message === 'Invalid login credentials' ? "That email and password don't match." : error.message)
    } else if (!data.session) {
      setError('Check your email and tap the confirm link, then come back and sign in here.')
      setMode('signin')
    } else {
      toast('Signed in, backing up your links'); onClose()
    }
  }

  if (session) {
    const status =
      syncState === 'syncing' ? 'Syncing…'
      : syncState === 'error' ? "Couldn't sync. It'll try again when you're online."
      : `Backed up ${ago(lastSynced)}`
    return (
      <Sheet title="Your account" onClose={onClose}>
        <p className="account-email">{session.user.email}</p>
        <p className={`muted small ${syncState === 'error' ? 'danger' : ''}`}>{status}</p>
        {!confirmOut ? (
          <>
            <button className="btn btn-primary btn-full" disabled={syncState === 'syncing'} onClick={() => syncNow()}>Sync now</button>
            <button className="btn btn-ghost btn-full" onClick={() => setConfirmOut(true)}>Sign out</button>
          </>
        ) : (
          <>
            <p className="note">Signing out removes your {links.length} links from this phone. They stay backed up and come back when you sign in again.</p>
            <button className="btn btn-danger btn-full" onClick={async () => { await signOut(); toast('Signed out'); onClose() }}>Sign out</button>
            <button className="btn btn-ghost btn-full" onClick={() => setConfirmOut(false)}>Cancel</button>
          </>
        )}
      </Sheet>
    )
  }

  const canSubmit = email.includes('@') && password.length >= 6
  return (
    <Sheet title={mode === 'signin' ? 'Sign in' : 'Create your account'} onClose={onClose}>
      <p className="muted">Sign in to keep your links safe and see them on your other devices.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (canSubmit) submit() }}>
        <input className="input input-top" type="email" inputMode="email" autoComplete="email" placeholder="Email"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="input" type="password" placeholder="Password (6+ characters)"
          autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn btn-primary btn-full" disabled={busy || !canSubmit}>
          {busy ? 'One moment…' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>
        <button type="button" className="btn btn-ghost btn-full" onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError('') }}>
          {mode === 'signin' ? 'New here? Create an account' : 'Already have an account? Sign in'}
        </button>
      </form>
      {error && <p className="note">{error}</p>}
    </Sheet>
  )
}

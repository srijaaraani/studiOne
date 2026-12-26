// Sign in with your email (a 6-digit code, no password), see backup status,
// sync by hand or sign out.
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

export default function AccountSheet({ onClose, toast }: { onClose: () => void; toast: (m: string) => void }) {
  const { session, syncState, lastSynced, syncNow, signOut, links } = useStash()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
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

  async function sendCode() {
    setBusy(true); setError('')
    const { error } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    setBusy(false)
    if (error) setError(error.message)
    else setStep('code')
  }

  async function verify() {
    setBusy(true); setError('')
    const { error } = await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError("That code didn't work. Check it, or send a new one.")
    else { toast('Signed in, backing up your links'); onClose() }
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

  return (
    <Sheet title="Back up your links" onClose={onClose}>
      <p className="muted">Sign in with your email to keep your links safe and see them on your other devices. No password, just a code.</p>
      {step === 'email' ? (
        <form onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) sendCode() }}>
          <input className="input input-top" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com"
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn btn-primary btn-full" disabled={busy || !email.includes('@')}>{busy ? 'Sending…' : 'Send code'}</button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (code.trim().length >= 6) verify() }}>
          <p className="small muted input-top">We sent a code to {email.trim()}.</p>
          <input className="input code-input" inputMode="numeric" autoComplete="one-time-code" placeholder="123456" maxLength={10}
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          <button className="btn btn-primary btn-full" disabled={busy || code.trim().length < 6}>{busy ? 'Checking…' : 'Sign in'}</button>
          <button type="button" className="btn btn-ghost btn-full" onClick={() => { setStep('email'); setCode(''); setError('') }}>Use a different email</button>
        </form>
      )}
      {error && <p className="note">{error}</p>}
    </Sheet>
  )
}

// The bar at the top of every page: an optional back button, studiOne, and on
// the right the light/dark switch and Sign in (or your account once signed in).
// Signed in, the switch sits right-most.
import type { ReactNode } from 'react'
import { useStash } from '../lib/store'
import { syncEnabled } from '../lib/config'
import { useOpenAccount } from '../lib/account'
import { useTheme } from '../lib/theme'
import { IconBack, IconMoon, IconSun } from './icons'

export default function TopBar({ back, extra }: { back?: () => void; extra?: ReactNode }) {
  const { session, syncState } = useStash()
  const openAccount = useOpenAccount()
  const { theme, toggle } = useTheme()
  const themeBtn = (
    <button key="theme" type="button" className="theme-btn" onClick={toggle} aria-label={theme === 'light' ? 'Switch to dark' : 'Switch to light'}>
      {theme === 'light' ? <IconMoon width={19} height={19} /> : <IconSun width={19} height={19} />}
    </button>
  )
  const account = syncEnabled ? (
    <button key="account" type="button" className={`account-btn ${session ? '' : 'account-btn-out'}`} onClick={openAccount}
      aria-label={session ? 'Your account' : 'Sign in'}>
      {session ? <><span className={`sync-dot sync-${syncState}`} />{(session.user.email ?? '?').charAt(0).toUpperCase()}</> : 'Sign in'}
    </button>
  ) : null
  return (
    <header className="topbar">
      <div className="top-left">
        {back && <button type="button" className="icon-btn back-btn" onClick={back} aria-label="Back"><IconBack /></button>}
        <span className="brand">studiOne</span>
      </div>
      <div className="top-right">
        {extra}
        {session ? [account, themeBtn] : [themeBtn, account]}
      </div>
    </header>
  )
}

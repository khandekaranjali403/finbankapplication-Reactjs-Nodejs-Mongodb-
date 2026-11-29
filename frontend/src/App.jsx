import { useCallback, useEffect, useState } from 'react'
import { clearSession, getAccessToken, getCurrentUser } from './api/auth.js'
import Auth from './components/Auth.jsx'
import MobileAuth from './components/MobileAuth.jsx'
import Dashboard from './components/Dashboard.jsx'
import './App.css'
import './mobile.css'
import './mpin.css'
import './imobile.css'

const IDLE_TIMEOUT_MS = 5 * 60 * 1000

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getAccessToken()))
  const [emailLogin, setEmailLogin] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const token = getAccessToken()
    if (!token) return

    getCurrentUser(token)
      .then(setUser)
      .catch(() => clearSession())
      .finally(() => setCheckingSession(false))
  }, [])

  const signOut = useCallback((message = '') => {
    clearSession()
    delete document.documentElement.dataset.theme
    setNotice(message)
    setUser(null)
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let timer
    const reset = () => {
      clearTimeout(timer)
      timer = setTimeout(() => signOut('You were signed out after 5 minutes of inactivity.'), IDLE_TIMEOUT_MS)
    }
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }))
    reset()
    return () => {
      clearTimeout(timer)
      events.forEach((name) => window.removeEventListener(name, reset))
    }
  }, [user, signOut])

  if (checkingSession) {
    return <main className="app-loading" aria-label="Loading your account"><span /></main>
  }

  if (user) {
    return <Dashboard
      user={user}
      onUserUpdate={setUser}
      onSignOut={() => signOut()}
    />
  }

  if (emailLogin) {
    return (
      <>
        <button className="mp-back" onClick={() => setEmailLogin(false)}>← Mobile banking</button>
        <Auth onAuthenticated={setUser} />
      </>
    )
  }

  return <MobileAuth onAuthenticated={setUser} onUseEmail={() => setEmailLogin(true)} notice={notice} />
}

export default App

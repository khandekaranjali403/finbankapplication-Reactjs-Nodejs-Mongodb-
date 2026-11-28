import { useEffect, useState } from 'react'
import { clearSession, getAccessToken, getCurrentUser } from './api/auth.js'
import Auth from './components/Auth.jsx'
import Dashboard from './components/Dashboard.jsx'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getAccessToken()))

  useEffect(() => {
    const token = getAccessToken()
    if (!token) return

    getCurrentUser(token)
      .then(setUser)
      .catch(() => clearSession())
      .finally(() => setCheckingSession(false))
  }, [])

  if (checkingSession) {
    return <main className="app-loading" aria-label="Loading your account"><span /></main>
  }

  if (user) {
    return <Dashboard
      user={user}
      onUserUpdate={setUser}
      onSignOut={() => {
        clearSession()
        delete document.documentElement.dataset.theme
        setUser(null)
      }}
    />
  }

  return <Auth onAuthenticated={setUser} />
}

export default App

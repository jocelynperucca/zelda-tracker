import { useCallback, useEffect, useState } from 'react'
import { api, getToken, setToken } from './api'
import Login from './Login'
import GameList from './GameList'
import Checklist from './Checklist'
import Account from './Account'
import Stats from './Stats'
import Triforce from './Triforce'
import { useTheme, ThemeToggle } from './theme'
import './App.css'

function App() {
  const [theme, toggleTheme] = useTheme()
  const [user, setUser] = useState(null)
  const [checkingLogin, setCheckingLogin] = useState(Boolean(getToken()))
  const [selectedGameId, setSelectedGameId] = useState(null) // null = show the game list
  const [page, setPage] = useState('games') // 'games' (list or a checklist) | 'stats' | 'account'

  // Going home (logo or "All games") always shows the game list
  const goHome = () => { setSelectedGameId(null); setPage('games') }
  const openGame = (gameId) => { setSelectedGameId(gameId); setPage('games') }
  const [statsGame, setStatsGame] = useState(null) // which game the Stats page opens on (null = all)
  const openStats = (gameId = null) => { setStatsGame(gameId); setPage('stats') }

  // If a token was saved from last time, ask the server who it belongs to.
  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => setToken(null))
      .finally(() => setCheckingLogin(false))
  }, [])

  function handleLoggedIn(token, loggedInUser) {
    setToken(token)
    setUser(loggedInUser)
  }

  const logOut = useCallback(() => {
    setToken(null)
    setUser(null)
    setSelectedGameId(null)
    setPage('games')
  }, [])

  if (checkingLogin) {
    return (
      <main className="app center">
        <Triforce size={48} className="pulse" />
      </main>
    )
  }

  if (!user) {
    return (
      <main className="app">
        <div className="login-theme"><ThemeToggle theme={theme} onToggle={toggleTheme} /></div>
        <Login onLoggedIn={handleLoggedIn} />
      </main>
    )
  }

  return (
    <main className="app">
      <header className="topbar">
        <button className="brand" onClick={goHome}>
          <Triforce size={26} />
          <span>Zelda Item Tracker</span>
        </button>
        <div className="user">
          <button className={page === 'stats' ? 'link nav-link active' : 'link nav-link'} onClick={() => openStats(null)}>
            Stats
          </button>
          <button
            className={page === 'account' ? 'user-pill active' : 'user-pill'}
            onClick={() => setPage('account')}
            title="Account settings"
          >
            {user.username}
          </button>
          <button className="link" onClick={logOut}>Log out</button>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      {page === 'account' ? (
        <Account user={user} onBack={goHome} onAuthError={logOut} />
      ) : page === 'stats' ? (
        // key: opening Stats for a different game starts the page fresh on that game
        <Stats key={statsGame ?? 'all'} initialGame={statsGame} onOpenGame={openGame} onAuthError={logOut} />
      ) : selectedGameId === null ? (
        <GameList onSelect={setSelectedGameId} onAuthError={logOut} />
      ) : (
        <Checklist gameId={selectedGameId} onBack={goHome} onOpenStats={openStats} onAuthError={logOut} />
      )}
    </main>
  )
}

export default App

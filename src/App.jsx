import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './App.css'
import AboutPage from './pages/AboutPage.jsx'
import HobbiesPage from './pages/HobbiesPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LivePage from './pages/LivePage.jsx'
import SocialsPage from './pages/SocialsPage.jsx'
import bgImage from './assets/Underoath.jpg'

const pageTitles = {
  '/': 'Home',
  '/about': 'About',
  '/socials': 'Socials',
  '/live': 'Live',
  '/hobbies': 'Hobbies',
}

function App() {
  const { pathname } = useLocation()
  const [liveState, setLiveState] = useState('loading')

  useEffect(() => {
    document.title = `blankeyy | ${pageTitles[pathname] || 'Home'}`
  }, [pathname])

  useEffect(() => {
    let active = true

    async function updateLiveStatus() {
      try {
        const response = await fetch('/api/twitch-status')
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error || 'Unable to fetch Twitch status')
        }
        if (active) {
          setLiveState(data.isLive ? 'live' : 'offline')
        }
      } catch {
        if (active) {
          setLiveState('unavailable')
        }
      }
    }

    void updateLiveStatus()
    const refresh = window.setInterval(updateLiveStatus, 60_000)

    return () => {
      active = false
      window.clearInterval(refresh)
    }
  }, [])

  const liveStatusDescription = {
    loading: 'Checking Twitch status',
    live: 'Streaming on Twitch now',
    offline: 'Currently offline',
    unavailable: 'Twitch status unavailable',
  }[liveState]

  return (
    <div className="app-container">
      <div
        className="image-background"
        style={{ backgroundImage: `url(${bgImage})` }}
        aria-hidden="true"
      />
      <div className="glow-orb" aria-hidden="true" />

      <header className="site-header">
        <NavLink className="brand" to="/" aria-label="blankeyy home">
          blankeyy<span>.</span>
        </NavLink>
        <nav className="top-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/socials">Socials</NavLink>
          <NavLink to="/hobbies">Hobbies</NavLink>
          <NavLink
            to="/live"
            className={`live-nav-link ${liveState === 'live' ? 'status-live' : 'status-offline'}`}
            aria-label={`Live: ${liveStatusDescription}`}
            title={liveStatusDescription}
          >
            <span className="status-dot" aria-hidden="true" />
            Live
          </NavLink>
        </nav>
      </header>

      <main className="page-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/socials" element={<SocialsPage />} />
          <Route path="/live" element={<LivePage liveState={liveState} />} />
          <Route path="/hobbies" element={<HobbiesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App

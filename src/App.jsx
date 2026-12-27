import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './App.css'
import AboutPage from './pages/AboutPage.jsx'
// import HobbiesPage from './pages/HobbiesPage.jsx'
import ArcadePage from './pages/ArcadePage.jsx'
import HomePage from './pages/HomePage.jsx'
import InquiriesPage from './pages/InquiriesPage.jsx'
import LivePage from './pages/LivePage.jsx'
import MatrixEffect from './pages/MatrixEffect.jsx'
import SocialsPage from './pages/SocialsPage.jsx'
import SpotifyPage from './pages/SpotifyPage.jsx'
import VisualizerPage from './pages/VisualizerPage.jsx'
import sunImage from './assets/sun.jpeg'

const pageTitles = {
  '/arcade': 'a r c a d e',
  '/visualizer': 'v i s u a l i z e r',
  '/about': 'a b o u t',
  '/socials': 's o c i a l s',
  '/live': 'l i v e',
  '/spotify': 's p o t i f y',
  // '/hobbies': 'h o b b i e s',
  '/inquiries': 'i n q u i r i e s',
}

function App() {
  const { pathname } = useLocation()
  const [liveState, setLiveState] = useState('loading')
  const [menuOpen, setMenuOpen] = useState(false)
  const [homeAnimationKey, setHomeAnimationKey] = useState(0)

  function navigateHome() {
    setMenuOpen(false)
    setHomeAnimationKey((key) => key + 1)
  }

  useEffect(() => {
    document.title = pathname === '/'
      ? 'b l a n k e y y'
      : `b l a n k e y y // ${pageTitles[pathname] || 'h o m e'}`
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

  useEffect(() => {
    if (!menuOpen) {
      return undefined
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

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
        aria-hidden="true"
      >
        <img className="rotating-sun" src={sunImage} alt="" />
      </div>
      <div className="glow-orb" aria-hidden="true" />
      {pathname !== '/' && <MatrixEffect />}

      <header className="site-header">
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
        <NavLink className="brand" to="/" aria-label="blankeyy home" onClick={navigateHome}>
          blankeyy<span></span>
        </NavLink>
        <nav
          className={`top-nav${menuOpen ? ' is-open' : ''}`}
          id="primary-navigation"
          aria-label="Main navigation"
        >
          <NavLink
            to="/live"
            className={`live-nav-link ${liveState === 'live' ? 'status-live' : 'status-offline'}`}
            aria-label={`Live: ${liveStatusDescription}`}
            title={liveStatusDescription}
            onClick={() => setMenuOpen(false)}
          >
            <span className="status-dot" aria-hidden="true" />
            Live
          </NavLink>
          <NavLink to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
          <NavLink to="/socials" onClick={() => setMenuOpen(false)}>Socials</NavLink>
          <NavLink to="/spotify" onClick={() => setMenuOpen(false)}>Spotify</NavLink>
          <NavLink to="/arcade" onClick={() => setMenuOpen(false)}>Arcade</NavLink>
          <NavLink to="/visualizer" onClick={() => setMenuOpen(false)}>Visualizer</NavLink>
          {/* <NavLink to="/hobbies" onClick={() => setMenuOpen(false)}>Hobbies</NavLink> */}
          <NavLink to="/inquiries" onClick={() => setMenuOpen(false)}>Inquiries</NavLink>
        </nav>
      </header>

      <main className="page-content">
        <Routes>
          <Route path="/" element={<HomePage key={homeAnimationKey} />} />
          <Route path="/arcade" element={<ArcadePage />} />
          <Route path="/visualizer" element={<VisualizerPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/socials" element={<SocialsPage />} />
          <Route path="/spotify" element={<SpotifyPage />} />
          <Route path="/live" element={<LivePage liveState={liveState} />} />
          {/* <Route path="/hobbies" element={<HobbiesPage />} /> */}
          <Route path="/inquiries" element={<InquiriesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App

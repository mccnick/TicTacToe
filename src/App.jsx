import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './App.css'
import AboutPage from './pages/AboutPage.jsx'
import HobbiesPage from './pages/HobbiesPage.jsx'
import HomePage from './pages/HomePage.jsx'
import LinksPage from './pages/LinksPage.jsx'
import LivePage from './pages/LivePage.jsx'
import bgImage from './assets/Underoath.jpg'

const pageTitles = {
  '/': 'Home',
  '/about': 'About',
  '/links': 'Links',
  '/live': 'Live',
  '/hobbies': 'Hobbies',
}

function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = `blankeyy | ${pageTitles[pathname] || 'Home'}`
  }, [pathname])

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
          <NavLink to="/links">Links</NavLink>
          <NavLink to="/live">Live</NavLink>
          <NavLink to="/hobbies">Hobbies</NavLink>
        </nav>
      </header>

      <main className="page-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/links" element={<LinksPage />} />
          <Route path="/live" element={<LivePage />} />
          <Route path="/hobbies" element={<HobbiesPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App

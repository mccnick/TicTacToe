import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import '@fontsource/vt323'
import ArcadeCabinet from '../arcade/ArcadeCabinet.jsx'
import '../arcade/arcade.css'

function ArcadePage() {
  const pageRef = useRef(null)
  // The key changes on every navigation, so clicking Arcade while already here scrolls again.
  const { key: navigationKey } = useLocation()

  useEffect(() => {
    const page = pageRef.current
    const fitsOnScreen = page.offsetHeight <= window.innerHeight
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    page.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      // On screens too short for the whole cabinet, favor the bottom, where the POWER button is.
      block: fitsOnScreen ? 'center' : 'end',
    })
  }, [navigationKey])

  return (
    <section ref={pageRef} className="arcade-page" aria-label="Arcade">
      <ArcadeCabinet />
    </section>
  )
}

export default ArcadePage

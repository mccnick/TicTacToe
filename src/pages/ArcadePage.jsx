import '@fontsource/vt323'
import ArcadeCabinet from '../arcade/ArcadeCabinet.jsx'
import '../arcade/arcade.css'
import { useScrollIntoPlace } from './useScrollIntoPlace.js'

function ArcadePage() {
  // On screens too short for the whole cabinet, favor the bottom, where the POWER button is.
  const pageRef = useScrollIntoPlace('end')

  return (
    <section ref={pageRef} className="arcade-page" aria-label="Arcade">
      <ArcadeCabinet />
    </section>
  )
}

export default ArcadePage

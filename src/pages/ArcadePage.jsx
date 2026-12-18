import '@fontsource/vt323'
import ArcadeCabinet from '../arcade/ArcadeCabinet.jsx'
import '../arcade/arcade.css'

function ArcadePage() {
  return (
    <section className="arcade-page" aria-label="Arcade">
      <ArcadeCabinet />
    </section>
  )
}

export default ArcadePage

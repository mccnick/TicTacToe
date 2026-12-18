import { getHomeLyricLines } from './homeLyricLines.js'

const homeLyricLines = getHomeLyricLines()

function HomeLyrics() {
  return (
    <aside className="home-lyrics home-lyrics-all" aria-label="Lyrics">
      {homeLyricLines.map((line, index) => (
        <p className="home-lyrics-line" key={`${index}-${line}`}>{line}</p>
      ))}
    </aside>
  )
}

export default HomeLyrics

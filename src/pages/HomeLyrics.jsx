import { lyricLines } from './homeLyricLines.js'


function HomeLyrics() {
  return (
    <aside className="home-lyrics home-lyrics-all" aria-label="Lyrics">
      {lyricLines.map((line, index) => (
        <p className="home-lyrics-line" key={`${index}-${line}`}>{line}</p>
      ))}
    </aside>
  )
}

export default HomeLyrics

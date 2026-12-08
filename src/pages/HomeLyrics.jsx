import { leftLyricLines, rightLyricLines } from './homeLyricLines.js'


function HomeLyrics() {
  return (
    <>
      <aside className="home-lyrics" aria-label="Left lyric column">
        {leftLyricLines.map((line, index) => (
          <p className="home-lyrics-line" key={index}>{line}</p>
        ))}
      </aside>
      <aside className="home-lyrics home-lyrics-right" aria-label="Right lyric column">
        {rightLyricLines.map((line, index) => (
          <p className="home-lyrics-line" key={index}>{line}</p>
        ))}
      </aside>
    </>
  )
}

export default HomeLyrics

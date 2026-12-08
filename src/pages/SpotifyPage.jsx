import { useEffect, useRef, useState } from 'react'

const wrappedYears = [2026, 2025, 2024, 2023, 2022]

function SpotifyPage() {
  const [playback, setPlayback] = useState({ state: 'loading' })
  const [wrappedIndex, setWrappedIndex] = useState(0)
  const swipeStart = useRef(null)

  useEffect(() => {
    let active = true
    let refreshTimeout

    async function updatePlayback() {
      try {
        const response = await fetch('/api/spotify-now-playing', {
          cache: 'no-store',
        })
        if (!response.headers.get('content-type')?.includes('application/json')) {
          throw new Error('Local Spotify API is unavailable. Start the full-stack dev server.')
        }
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error || 'Unable to load Spotify playback.')
        }

        if (active) {
          setPlayback(
            data.track
              ? { state: data.isPlaying ? 'playing' : 'paused', track: data.track }
              : { state: 'idle' },
          )
        }
      } catch (error) {
        if (active) {
          setPlayback({
            state: 'error',
            message: error.message || 'Unable to load Spotify playback.',
          })
        }
      } finally {
        if (active) {
          refreshTimeout = window.setTimeout(updatePlayback, 30_000)
        }
      }
    }

    void updatePlayback()
    return () => {
      active = false
      window.clearTimeout(refreshTimeout)
    }
  }, [])

  const playbackDescription = {
    loading: 'Checking Spotify…',
    playing: 'Listening now',
    paused: 'Last playing',
    idle: 'Not listening right now',
    error: playback.message,
  }[playback.state]
  const wrappedYear = wrappedYears[wrappedIndex]

  function showWrapped(direction) {
    setWrappedIndex((index) =>
      Math.max(0, Math.min(wrappedYears.length - 1, index + direction)),
    )
  }

  function handleWrappedPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    swipeStart.current = { x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function handleWrappedPointerUp(event) {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start) return

    const deltaX = event.clientX - start.x
    const deltaY = event.clientY - start.y
    if (Math.abs(deltaX) < 45 || Math.abs(deltaX) <= Math.abs(deltaY)) return
    showWrapped(deltaX < 0 ? 1 : -1)
  }

  function handleWrappedKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      showWrapped(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      showWrapped(1)
    }
  }

  return (
    <section className="page-panel spotify-panel">
      <p className="eyebrow">On repeat</p>
      <h1 className="page-title">Spotify</h1>

      <section className="spotify-section" aria-labelledby="spotify-now-heading">
        <h2 className="spotify-section-title" id="spotify-now-heading">Now listening</h2>
        <article className={`spotify-now-card spotify-now-${playback.state}`}>
          {playback.track?.albumImage && (
            <img
              className="spotify-now-art"
              src={playback.track.albumImage}
              alt={`${playback.track.album} cover`}
            />
          )}
          <div className="spotify-now-copy" aria-live="polite">
            <p className="spotify-now-status">{playbackDescription}</p>
            {playback.track && (
              <>
                <h3>{playback.track.name}</h3>
                <p>{playback.track.artists.join(', ')}</p>
              </>
            )}
            {playback.track?.url && (
              <a href={playback.track.url} target="_blank" rel="noreferrer">
                Open in Spotify
              </a>
            )}
          </div>
        </article>
      </section>

      <section className="spotify-section" aria-labelledby="spotify-wrapped-heading">
        <h2 className="spotify-section-title" id="spotify-wrapped-heading">
          Spotify Wrapped
        </h2>
        <p className="spotify-section-intro">Here are my Spotify Wrapped from recent years:</p>
        <div className="wrapped-deck" aria-label="Spotify Wrapped cards">
          {wrappedIndex > 0 && (
            <div className="wrapped-preview wrapped-preview-left" aria-hidden="true">
              <img src={`/spotify-wrapped/${wrappedYears[wrappedIndex - 1]}.png`} alt="" />
            </div>
          )}
          {wrappedIndex < wrappedYears.length - 1 && (
            <div className="wrapped-preview wrapped-preview-right" aria-hidden="true">
              <img src={`/spotify-wrapped/${wrappedYears[wrappedIndex + 1]}.png`} alt="" />
            </div>
          )}
          <figure
            className="wrapped-card"
            key={wrappedYear}
            onPointerDown={handleWrappedPointerDown}
            onPointerUp={handleWrappedPointerUp}
            onPointerCancel={() => { swipeStart.current = null }}
            onKeyDown={handleWrappedKeyDown}
            tabIndex={0}
            aria-label={`Spotify Wrapped ${wrappedYear}. Swipe left for older years or right for newer years.`}
          >
            <img
              src={`/spotify-wrapped/${wrappedYear}.png`}
              alt={`Spotify Wrapped ${wrappedYear}`}
              draggable="false"
              decoding="async"
            />
            <figcaption aria-live="polite">{wrappedYear}</figcaption>
          </figure>
        </div>
        <div className="wrapped-controls" aria-label="Wrapped navigation">
          <button
            type="button"
            aria-label="Show newer Wrapped"
            onClick={() => showWrapped(-1)}
            disabled={wrappedIndex === 0}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            aria-label="Show older Wrapped"
            onClick={() => showWrapped(1)}
            disabled={wrappedIndex === wrappedYears.length - 1}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      <section className="spotify-section" aria-labelledby="spotify-favorites-heading">
        <h2 className="spotify-section-title" id="spotify-favorites-heading">
          Nick&apos;s Favs
        </h2>
        <div className="spotify-playlist-embed">
          <iframe
            title="Nick's Favs Spotify playlist"
            src="https://open.spotify.com/embed/playlist/7F5x4y4ohjwDp0TWIWJPtd?utm_source=generator&theme=0&si=63c7b22523c24d4c"
            height="352"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </div>
      </section>
    </section>
  )
}

export default SpotifyPage

import { useEffect, useMemo, useState } from 'react'

const TWITCH_CHANNEL_LOGIN = 'nickeh30'

function LivePage() {
  const [liveState, setLiveState] = useState('loading')
  const [followers, setFollowers] = useState(null)
  const [followerError, setFollowerError] = useState(false)
  const playerUrl = useMemo(() => {
    const url = new URL('https://player.twitch.tv/')
    url.searchParams.set('channel', TWITCH_CHANNEL_LOGIN)
    url.searchParams.set('parent', window.location.hostname)
    url.searchParams.set('autoplay', 'false')
    url.searchParams.set('muted', 'true')
    return url.toString()
  }, [])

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

    async function loadFollowers() {
      try {
        const response = await fetch('/api/twitch-followers')
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error || 'Unable to fetch Twitch followers')
        }
        if (active) {
          setFollowers(data.total)
        }
      } catch {
        if (active) {
          setFollowerError(true)
        }
      }
    }

    void updateLiveStatus()
    void loadFollowers()
    const refresh = window.setInterval(updateLiveStatus, 60_000)

    return () => {
      active = false
      window.clearInterval(refresh)
    }
  }, [])

  const statusLabels = {
    loading: 'Checking stream status…',
    live: 'Live now',
    offline: 'Currently offline',
    unavailable: 'Live status unavailable',
  }

  return (
    <section className="page-panel live-panel">
      <p className="eyebrow">Twitch</p>
      <h1 className="page-title">Live</h1>
      <div className={`live-status status-${liveState}`} role="status" aria-live="polite">
        <span className="status-dot" aria-hidden="true" />
        {statusLabels[liveState]}
        {!followerError && followers !== null && (
          <span className="follower-count">
            {new Intl.NumberFormat().format(followers)} followers
          </span>
        )}
        {followerError && <span className="follower-count">Follower count unavailable</span>}
      </div>

      <div className="twitch-player">
        <iframe
          title="NickEh30 Twitch stream"
          src={playerUrl}
          allowFullScreen
          loading="lazy"
        />
      </div>
      <a
        className="link-card highlight twitch-link"
        href={`https://www.twitch.tv/${TWITCH_CHANNEL_LOGIN}`}
        target="_blank"
        rel="noreferrer"
      >
        Open channel on Twitch
      </a>
    </section>
  )
}

export default LivePage

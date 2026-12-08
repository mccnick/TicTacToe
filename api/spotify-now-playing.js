function getSpotifyCredentials() {
  return {
    clientId: process.env.SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
    refreshToken: process.env.SPOTIFY_REFRESH_TOKEN,
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { clientId, clientSecret, refreshToken } = getSpotifyCredentials()
  if (!clientId || !clientSecret || !refreshToken) {
    return res.status(503).json({
      error: 'Add SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, and SPOTIFY_REFRESH_TOKEN to the server environment.',
    })
  }

  try {
    const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
    })
    const tokenData = await tokenResponse.json()
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error(`Spotify token request failed (${tokenResponse.status})`)
    }

    const playbackResponse = await fetch(
      'https://api.spotify.com/v1/me/player/currently-playing',
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
    )
    if (playbackResponse.status === 204) {
      return res.status(200).json({ isPlaying: false, track: null })
    }
    if (!playbackResponse.ok) {
      throw new Error(`Spotify playback request failed (${playbackResponse.status})`)
    }

    const playbackData = await playbackResponse.json()
    const item = playbackData.item
    const track = item
      ? {
          name: item.name,
          artists: item.artists.map(({ name }) => name),
          album: item.album.name,
          albumImage: item.album.images[0]?.url ?? null,
          url: item.external_urls.spotify,
        }
      : null

    return res.status(200).json({
      isPlaying: playbackData.is_playing === true,
      track,
    })
  } catch (error) {
    console.error('Unable to fetch Spotify playback:', error)
    return res.status(502).json({ error: 'Spotify playback is temporarily unavailable.' })
  }
}

let tokenCache = {
  value: null,
  expiresAt: 0,
}

function getCredentials() {
  const clientId = process.env.TWITCH_CLIENT_ID
  const clientSecret = process.env.TWITCH_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error('TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET must be configured')
  }

  return { clientId, clientSecret }
}

async function parseResponse(response, context) {
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || `${context}: ${response.statusText}`)
  }
  return data
}

export async function getAppAccessToken() {
  const now = Date.now()
  if (tokenCache.value && tokenCache.expiresAt > now + 10_000) {
    return tokenCache.value
  }

  const { clientId, clientSecret } = getCredentials()
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'client_credentials',
  })
  const response = await fetch('https://id.twitch.tv/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  const data = await parseResponse(response, 'Failed to fetch Twitch token')

  if (!data.access_token) {
    throw new Error('Twitch token response did not include an access token')
  }

  tokenCache = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  }
  return tokenCache.value
}

export async function getTwitchUserId(accessToken) {
  const { clientId } = getCredentials()
  const login = process.env.TWITCH_CHANNEL_LOGIN || 'blankeyy'
  const url = new URL('https://api.twitch.tv/helix/users')
  url.searchParams.set('login', login)

  const response = await fetch(url, {
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${accessToken}`,
    },
  })
  const data = await parseResponse(response, 'Failed to fetch Twitch user info')

  if (!data.data?.length) {
    throw new Error('Twitch channel was not found')
  }
  return data.data[0].id
}

export async function fetchTwitchEndpoint(path, accessToken) {
  const { clientId } = getCredentials()
  const response = await fetch(`https://api.twitch.tv/helix/${path}`, {
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${accessToken}`,
    },
  })

  return parseResponse(response, `Failed to fetch Twitch ${path}`)
}

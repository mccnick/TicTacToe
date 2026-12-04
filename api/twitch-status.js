import { fetchTwitchEndpoint, getAppAccessToken, getTwitchUserId } from '../server/twitch.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const accessToken = await getAppAccessToken()
    const userId = await getTwitchUserId(accessToken)
    const params = new URLSearchParams({ user_id: userId })
    const data = await fetchTwitchEndpoint(`streams?${params}`, accessToken)

    if (!Array.isArray(data.data)) {
      throw new Error('Twitch stream response did not include stream data')
    }

    return res.status(200).json({ isLive: data.data.length > 0 })
  } catch (error) {
    console.error('Unable to fetch Twitch status:', error)
    return res.status(500).json({ error: 'Unable to fetch Twitch status' })
  }
}

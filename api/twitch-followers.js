import { fetchTwitchEndpoint, getAppAccessToken, getTwitchUserId } from '../server/twitch.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const accessToken = await getAppAccessToken()
    const userId = await getTwitchUserId(accessToken)
    const params = new URLSearchParams({ broadcaster_id: userId })
    const data = await fetchTwitchEndpoint(`channels/followers?${params}`, accessToken)

    if (!Number.isFinite(data.total)) {
      throw new Error('Twitch followers response did not include a total')
    }

    return res.status(200).json({ total: data.total })
  } catch (error) {
    console.error('Unable to fetch Twitch followers:', error)
    return res.status(500).json({ error: 'Unable to fetch Twitch followers' })
  }
}

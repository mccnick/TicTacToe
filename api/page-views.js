const VIEW_COUNT_KEY = 'site-page-views'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!redisUrl || !redisToken) {
    return res.status(503).json({ error: 'The site view counter is not configured.' })
  }

  try {
    const response = await fetch(redisUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['INCR', VIEW_COUNT_KEY]),
    })
    const data = await response.json()
    if (!response.ok || !Number.isSafeInteger(data.result)) {
      throw new Error(`Upstash counter request failed (${response.status})`)
    }

    return res.status(200).json({ views: data.result })
  } catch (error) {
    console.error('Unable to increment site page views:', error)
    return res.status(502).json({ error: 'The site view counter is unavailable.' })
  }
}

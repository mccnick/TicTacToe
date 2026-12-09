import { createHmac } from 'node:crypto'

const VIEW_COUNT_KEY = 'site-page-views'
const DEDUPE_TTL_SECONDS = 24 * 60 * 60
const COUNT_ONCE_SCRIPT = `
local is_new_view = redis.call('SET', KEYS[1], '1', 'NX', 'EX', ARGV[1])
if is_new_view then
  return redis.call('INCR', KEYS[2])
end
return tonumber(redis.call('GET', KEYS[2]) or '0')
`

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN
  const hashSecret = process.env.PAGE_VIEW_HASH_SECRET
  if (!redisUrl || !redisToken || !hashSecret) {
    return res.status(503).json({ error: 'The site view counter is not configured.' })
  }

  const forwardedFor = req.headers['x-forwarded-for']
  const forwardedIp = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)
    ?.split(',')[0]
    ?.trim()
  const realIp = req.headers['x-real-ip']
  const clientIp = (
    forwardedIp ||
    (Array.isArray(realIp) ? realIp[0] : realIp) ||
    req.socket?.remoteAddress
  )?.trim().toLowerCase()
  if (!clientIp) {
    return res.status(503).json({ error: 'Unable to determine visitor IP.' })
  }

  try {
    const visitorHash = createHmac('sha256', hashSecret).update(clientIp).digest('hex')
    const response = await fetch(redisUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        'EVAL',
        COUNT_ONCE_SCRIPT,
        '2',
        `${VIEW_COUNT_KEY}:visitor:${visitorHash}`,
        VIEW_COUNT_KEY,
        DEDUPE_TTL_SECONDS,
      ]),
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

const GAMES = new Set(['2048', 'asteroids', 'blockdrop', 'sudoku', 'snake', 'neonracer', 'paddleduel'])
const LEADERBOARD_SIZE = 10
const MAX_SCORE = 100_000_000
const NAME_PATTERN = /^[A-Z0-9_-](?:[A-Z0-9 _-]{0,10}[A-Z0-9_-])?$/

function normalizeName(value) {
  return typeof value === 'string'
    ? value.toUpperCase().replace(/\s+/g, ' ').trim()
    : ''
}

async function runRedisPipeline(commands) {
  const response = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  })
  const data = await response.json()
  if (!response.ok || !Array.isArray(data) || data.some((item) => item.error)) {
    throw new Error(`Upstash leaderboard request failed (${response.status})`)
  }
  return data.map((item) => item.result)
}

function toEntries(flatResult) {
  const entries = []
  for (let index = 0; index < flatResult.length; index += 2) {
    entries.push({
      rank: index / 2 + 1,
      name: flatResult[index],
      score: Number(flatResult[index + 1]),
    })
  }
  return entries
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return res.status(503).json({ error: 'The arcade leaderboard is not configured.' })
  }

  const game = req.method === 'GET' ? req.query?.game : req.body?.game
  if (!GAMES.has(game)) {
    return res.status(400).json({ error: 'Unknown game.' })
  }

  const key = `arcade:leaderboard:${game}`
  const topCommand = ['ZREVRANGE', key, '0', String(LEADERBOARD_SIZE - 1), 'WITHSCORES']

  try {
    if (req.method === 'GET') {
      const [top] = await runRedisPipeline([topCommand])
      return res.status(200).json({ game, entries: toEntries(top), player: null })
    }

    const name = normalizeName(req.body?.name)
    const score = req.body?.score
    if (!NAME_PATTERN.test(name)) {
      return res.status(400).json({ error: 'Names must be 1-12 letters, numbers, spaces, _ or -.' })
    }
    if (!Number.isSafeInteger(score) || score < 0 || score > MAX_SCORE) {
      return res.status(400).json({ error: 'Invalid score.' })
    }

    // Plain ZADD replaces any older score for the same name, even if it was higher.
    const [, top, rank] = await runRedisPipeline([
      ['ZADD', key, String(score), name],
      topCommand,
      ['ZREVRANK', key, name],
    ])

    return res.status(200).json({
      game,
      entries: toEntries(top),
      player: { name, score, rank: Number.isInteger(rank) ? rank + 1 : null },
    })
  } catch (error) {
    console.error('Arcade leaderboard error:', error)
    return res.status(502).json({ error: 'The arcade leaderboard is unavailable.' })
  }
}

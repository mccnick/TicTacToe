export const NAME_MAX_LENGTH = 12
export const NAME_PATTERN = /^[A-Z0-9_-](?:[A-Z0-9 _-]{0,10}[A-Z0-9_-])?$/

export function sanitizeNameInput(value) {
  return value.toUpperCase().replace(/[^A-Z0-9 _-]/g, '').replace(/\s+/g, ' ').slice(0, NAME_MAX_LENGTH)
}

async function request(url, options) {
  const response = await fetch(url, options)
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Leaderboard unavailable')
  }
  return data
}

export function submitScore(game, name, score) {
  return request('/api/arcade-leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ game, name, score }),
  })
}

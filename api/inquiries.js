const INQUIRY_RECIPIENT = 'blankeyy_tech@outlook.com'
const ALLOWED_INTERESTS = new Set([
  'New website',
  'Redesign or updates',
  'Custom features',
  'Hosting',
  'Ongoing maintenance',
  'Help figuring it out',
])
const ALLOWED_BUDGETS = new Set([
  'Under $50',
  '$50–$100',
  '$100–$150',
  '$150+',
  'Not sure yet',
])
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const RATE_LIMIT_MAX_REQUESTS = 3
const requestsByClient = new Map()

function getClientKey(req) {
  const forwardedFor = req.headers?.['x-forwarded-for']
  const forwardedAddress = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor
  const address =
    typeof forwardedAddress === 'string'
      ? forwardedAddress
      : typeof req.socket?.remoteAddress === 'string'
        ? req.socket.remoteAddress
        : 'unknown'
  return address.split(',')[0].trim() || 'unknown'
}

function getRateLimitRetryAfter(clientKey) {
  const now = Date.now()
  // Function instances do not share memory, so this limits bursts per instance.
  for (const [key, request] of requestsByClient) {
    if (request.resetAt <= now) {
      requestsByClient.delete(key)
    }
  }

  const previous = requestsByClient.get(clientKey)
  if (!previous || previous.resetAt <= now) {
    requestsByClient.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return 0
  }
  if (previous.count >= RATE_LIMIT_MAX_REQUESTS) {
    return Math.ceil((previous.resetAt - now) / 1000)
  }

  previous.count += 1
  return 0
}

function isValidDate(value) {
  if (!value) {
    return true
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

function hasAtLeastTwoSentences(value) {
  return (value.match(/[.!?]+(?=\s|$)/g) || []).length >= 2
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Invalid inquiry details.' })
  }
  if (
    ['company', 'links', 'idealLaunchDate'].some(
      (field) => body[field] !== undefined && typeof body[field] !== 'string',
    )
  ) {
    return res.status(400).json({ error: 'Invalid inquiry details.' })
  }

  const handle = typeof body.handle === 'string' ? body.handle.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const interests = body.interests
  const project = typeof body.project === 'string' ? body.project.trim() : ''
  const budget = typeof body.budget === 'string' ? body.budget : ''
  const links = typeof body.links === 'string' ? body.links.trim() : ''
  const idealLaunchDate =
    typeof body.idealLaunchDate === 'string' ? body.idealLaunchDate.trim() : ''
  const company = typeof body.company === 'string' ? body.company.trim() : ''

  if (company) {
    return res.status(400).json({ error: 'Invalid inquiry details.' })
  }
  if (budget === 'Under $50') {
    return res.status(400).json({
      error: "Sorry, I don't do commissions under $50. Serious inquiries only please.",
    })
  }
  if (
    !handle ||
    handle.length > 80 ||
    !email ||
    email.length > 254 ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
    !Array.isArray(interests) ||
    interests.length === 0 ||
    interests.some((interest) => !ALLOWED_INTERESTS.has(interest)) ||
    new Set(interests).size !== interests.length ||
    !project ||
    project.length > 5000 ||
    !ALLOWED_BUDGETS.has(budget) ||
    links.length > 1000 ||
    !isValidDate(idealLaunchDate)
  ) {
    return res.status(400).json({ error: 'Please check the required inquiry fields.' })
  }
  if (!hasAtLeastTwoSentences(project)) {
    return res.status(400).json({
      error: 'Please describe your project in at least two complete sentences.',
    })
  }

  const retryAfter = getRateLimitRetryAfter(getClientKey(req))
  if (retryAfter > 0) {
    res.setHeader('Retry-After', String(retryAfter))
    return res.status(429).json({ error: 'Too many inquiries. Please try again later.' })
  }

  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.INQUIRY_FROM_EMAIL
  if (!apiKey || !from) {
    console.error('Inquiry delivery requires RESEND_API_KEY and INQUIRY_FROM_EMAIL.')
    return res.status(503).json({
      error: `Inquiry delivery is not configured yet. Please email ${INQUIRY_RECIPIENT} directly.`,
    })
  }

  const text = [
    `Twitch or online handle: ${handle}`,
    `Email: ${email}`,
    `Interested in: ${interests.join(', ')}`,
    'About the person and project:',
    project,
    `Estimated project budget: ${budget}`,
    `Links: ${links || 'Not provided'}`,
    `Ideal launch date: ${idealLaunchDate || 'Not provided'}`,
  ].join('\n\n')

  let response
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [INQUIRY_RECIPIENT],
        reply_to: email,
        subject: 'New portfolio website inquiry',
        text,
      }),
    })
  } catch (error) {
    console.error('Unable to reach Resend for inquiry delivery:', error)
    return res.status(502).json({
      error: `Unable to send your inquiry right now. Please email ${INQUIRY_RECIPIENT} directly.`,
    })
  }

  if (!response.ok) {
    console.error(`Resend rejected an inquiry email with status ${response.status}.`)
    return res.status(502).json({
      error: `Unable to send your inquiry right now. Please email ${INQUIRY_RECIPIENT} directly.`,
    })
  }

  return res.status(200).json({ sent: true })
}

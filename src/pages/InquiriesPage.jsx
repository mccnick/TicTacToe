import { useState } from 'react'

const interestOptions = [
  'New website',
  'Redesign or updates',
  'Custom features',
  'Hosting',
  'Ongoing maintenance',
  'Help figuring it out',
]

const budgetOptions = [
  'Under $50',
  '$50–$100',
  '$100–$150',
  '$150+',
  'Not sure yet',
]

const initialForm = {
  handle: '',
  email: '',
  interests: [],
  project: '',
  budget: '',
  links: '',
  idealLaunchDate: '',
  company: '',
}

const fallbackMessage =
  'Your inquiry could not be sent. Please try again or email blankeyy_tech@outlook.com.'

function hasAtLeastTwoSentences(value) {
  return (value.match(/[.!?]+(?=\s|$)/g) || []).length >= 2
}

const underMinimumBudgetMessage =
  "Sorry, I don't do commissions under $50. Serious inquiries only please."

function InquiriesPage() {
  const [form, setForm] = useState(initialForm)
  const [interestError, setInterestError] = useState('')
  const [projectError, setProjectError] = useState('')
  const [notice, setNotice] = useState(null)
  const [isSending, setIsSending] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    if (name === 'project' && hasAtLeastTwoSentences(value)) {
      setProjectError('')
    }
  }

  function updateInterests(event) {
    const { checked, value } = event.target
    setForm((current) => ({
      ...current,
      interests: checked
        ? [...current.interests, value]
        : current.interests.filter((interest) => interest !== value),
    }))
    if (checked) {
      setInterestError('')
    }
  }

  async function sendInquiry(event) {
    event.preventDefault()
    setNotice(null)

    if (form.budget === 'Under $50') {
      return
    }
    if (form.interests.length === 0) {
      setInterestError('Choose at least one option.')
      return
    }
    if (!hasAtLeastTwoSentences(form.project)) {
      setProjectError('Please describe your project in at least two complete sentences.')
      return
    }
    setProjectError('')

    setIsSending(true)
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || fallbackMessage)
      }

      setForm({ ...initialForm, interests: [] })
      setNotice({ type: 'success', message: 'Thanks! Your inquiry has been sent.' })
    } catch (error) {
      setNotice({
        type: 'error',
        message:
          error instanceof Error && error.name !== 'SyntaxError'
            ? error.message
            : fallbackMessage,
      })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <section className="page-panel inquiries-panel">
      <p className="eyebrow">Let’s collab 🤝</p>
      <h1 className="page-title">Inquiries</h1>
      <p className="page-intro">
        Want a custom website for your stream, portfolio, or community? Tell me
        about what you do and what you have in mind. I can build it to your liking, host it,
        and maintain it for one fixed price.
      </p>

      <form className="inquiry-form" onSubmit={sendInquiry} aria-busy={isSending}>
        <div className="inquiry-field">
          <label htmlFor="inquiry-handle">
            Twitch or online handle <span aria-hidden="true">*</span>
          </label>
          <input
            autoComplete="nickname"
            id="inquiry-handle"
            name="handle"
            onChange={updateField}
            placeholder="@yourhandle"
            required
            maxLength={80}
            value={form.handle}
          />
        </div>

        <div className="inquiry-field">
          <label htmlFor="inquiry-email">
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            autoComplete="email"
            id="inquiry-email"
            name="email"
            onChange={updateField}
            placeholder="you@example.com"
            required
            maxLength={254}
            type="email"
            value={form.email}
          />
          <p className="inquiry-help">Where should I reply?</p>
        </div>

        <fieldset
          className="inquiry-fieldset"
          aria-describedby={interestError ? 'interest-error' : 'interest-help'}
          aria-invalid={Boolean(interestError)}
          aria-required="true"
        >
          <legend>
            What are you interested in? <span aria-hidden="true">*</span>
          </legend>
          <p className="inquiry-help" id="interest-help">Choose all that apply.</p>
          <div className="inquiry-interest-grid">
            {interestOptions.map((option) => (
              <label className="inquiry-interest-option" key={option}>
                <input
                  checked={form.interests.includes(option)}
                  name="interests"
                  onChange={updateInterests}
                  type="checkbox"
                  value={option}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
          {interestError && (
            <p className="inquiry-error" id="interest-error" role="alert">
              {interestError}
            </p>
          )}
        </fieldset>

        <div className="inquiry-field">
          <label htmlFor="inquiry-project">
            Tell me about yourself and your project <span aria-hidden="true">*</span>
          </label>
          <p className="inquiry-help" id="project-help">
            What do you stream, create, or do? What would you like your site to
            help you with? Please write at least two sentences.
          </p>
          <textarea
            aria-describedby={projectError ? 'project-help project-error' : 'project-help'}
            aria-invalid={Boolean(projectError)}
            id="inquiry-project"
            maxLength={5000}
            name="project"
            onChange={updateField}
            required
            rows={5}
            value={form.project}
          />
          {projectError && (
            <p className="inquiry-error" id="project-error" role="alert">
              {projectError}
            </p>
          )}
        </div>

        <div className="inquiry-field">
          <label htmlFor="inquiry-budget">
            Estimated project budget <span aria-hidden="true">*</span>
          </label>
          <select
            aria-describedby={form.budget === 'Under $50' ? 'budget-error' : undefined}
            aria-invalid={form.budget === 'Under $50'}
            id="inquiry-budget"
            name="budget"
            onChange={updateField}
            required
            value={form.budget}
          >
            <option disabled value="">Select a range</option>
            {budgetOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          {form.budget === 'Under $50' && (
            <p className="inquiry-error" id="budget-error" role="alert">
              {underMinimumBudgetMessage}
            </p>
          )}
        </div>

        <div className="inquiry-field">
          <label htmlFor="inquiry-links">Links (optional)</label>
          <textarea
            id="inquiry-links"
            maxLength={1000}
            name="links"
            onChange={updateField}
            placeholder="Your Twitch channel, current site, or sites you like"
            rows={2}
            value={form.links}
          />
        </div>

        <div className="inquiry-field">
          <label htmlFor="inquiry-launch-date">Ideal launch date (optional)</label>
          <input
            id="inquiry-launch-date"
            name="idealLaunchDate"
            onChange={updateField}
            type="date"
            value={form.idealLaunchDate}
          />
        </div>

        <div className="inquiry-honeypot" aria-hidden="true">
          <label htmlFor="inquiry-company">Leave this field empty</label>
          <input
            autoComplete="off"
            id="inquiry-company"
            name="company"
            onChange={updateField}
            tabIndex={-1}
            value={form.company}
          />
        </div>

        {notice && (
          <p
            className={`inquiry-notice ${notice.type}`}
            role={notice.type === 'error' ? 'alert' : 'status'}
          >
            {notice.message}
          </p>
        )}

        <button
          className="link-card highlight inquiry-submit"
          disabled={isSending || form.budget === 'Under $50'}
          type="submit"
        >
          {isSending ? 'Sending…' : 'Send inquiry'}
        </button>
        <p className="inquiry-help">
          Your details will be sent to Nick so he can reply to your inquiry.
        </p>
      </form>
    </section>
  )
}

export default InquiriesPage

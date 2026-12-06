import profilePic from '../assets/image.jpg'

const featuredCards = [
  {
    href: 'https://www.twitch.tv/blankeyy',
    label: 'Watch me live on Twitch',
    highlight: true,
  },
  { href: 'https://www.twitch.tv/subs/blankeyy', label: 'Subscribe on Twitch' },
  { href: 'https://discord.gg/ayZseEsfjU', label: 'Join my Discord server' },
  { href: 'https://streamlabs.com/blankeyy/tip', label: 'Send a tip' },
]

const socials = [
  { href: 'https://x.com/blankeyytv', label: 'X' },
  { href: 'https://www.tiktok.com/@blankeyytv', label: 'TikTok' },
  { href: 'https://instagram.com/blvnke', label: 'Instagram' },
  { href: 'https://medal.tv/u/blankeyy', label: 'Medal' },
  {
    href: 'https://open.spotify.com/user/7iosa6zosbstnzn6jxm1s0qqc',
    label: 'Spotify',
  },
  { href: 'mailto:blankeyytv@outlook.com', label: 'Email' },
]

function SocialsPage() {
  return (
    <div className="content-wrapper">
      <header className="profile-section">
        <div className="avatar-container">
          <img src={profilePic} alt="blankeyy" className="avatar" />
        </div>
        <h1 className="username">@blankeyy</h1>
        <p className="bio">Twitch streamer · Software engineer · VALORANT</p>
      </header>

      <section className="link-stack" aria-label="Featured links">
        {featuredCards.map(({ href, label, highlight }) => (
          <a
            key={href}
            href={href}
            className={`link-card${highlight ? ' highlight' : ''}`}
            target="_blank"
            rel="noreferrer"
          >
            {label}
          </a>
        ))}
      </section>

      <section className="social-section" aria-label="Social links">
        <p className="bio">Find me elsewhere</p>
        <nav className="social-row" aria-label="Social media">
          {socials.map(({ href, label }, index) => (
            <span className="social-item" key={href}>
              {index > 0 && <span className="dot" aria-hidden="true">·</span>}
              <a
                href={href}
                className="social-icon"
                target={href.startsWith('mailto:') ? undefined : '_blank'}
                rel={href.startsWith('mailto:') ? undefined : 'noreferrer'}
              >
                {label}
              </a>
            </span>
          ))}
        </nav>
      </section>

      <div className="spotify-embed">
        <iframe
          title="Spotify song embed"
          src="https://open.spotify.com/embed/track/08on2wzs5D8ccY4oRrMR7G?utm_source=generator&theme=0"
          width="100%"
          height="152"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      </div>
    </div>
  )
}

export default SocialsPage

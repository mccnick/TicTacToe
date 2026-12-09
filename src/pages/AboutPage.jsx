import profilePic from '../assets/nick_pfp.jpeg'

const technologies = [
  'React',
  'React Router',
  'Vite',
  'CSS',
  'JavaScript',
  'Spotify API',
  'Twitch API',
  'Resend API',
  'Vercel',
  'GitHub',
  'Upstash Redis',
]

function AboutPage() {
  return (
    <section className="page-panel about-panel">
      <div className="about-photo">
        <img src={profilePic} alt="Nick" />
      </div>

      <div className="about-copy">
        <p className="eyebrow">About me</p>
        <h1 className="page-title">Hey, I’m Nick.</h1>
        <p className="page-intro">
          Blankeyy is my online handle. I’m a software engineer who enjoys building cool stuff. I went to ISU — roll clones 🌪️
        </p>
        <p className="about-note">
          When I’m afk, you’ll usually find me listening to
          music, working out, or diving into new/old hobbies!
        </p>



        <div className="about-interests" aria-label="A few things I enjoy">
          <span>Software Engineering</span>
          <span>VALORANT</span>
          <span>Metalcore Music</span>
          <span>Working out</span>
          <span>Tattoos</span>
          <span>Snowboarding</span>
          <span>Traveling</span>
          <span>Sneakerhead</span>
          <span>College/Pro Sports</span>
        </div>

        <section className="about-tech-stack" aria-labelledby="about-tech-heading">
          <p>I made this website to show off my sick skillz in a more personal way.</p>
          <p id="about-tech-heading">Tech Stack:</p>
          <div
            className="about-tech-marquee"
            role="group"
            aria-label="Technologies used on this website"
          >
            <div className="about-tech-marquee-track">
              {[false, true].map((isDuplicate) => (
                <ul
                  key={isDuplicate ? 'duplicate' : 'primary'}
                  className="about-tech-marquee-group"
                  aria-hidden={isDuplicate ? 'true' : undefined}
                >
                  {technologies.map((technology) => (
                    <li key={technology}>{technology}</li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </section>
      </div>
    </section>
  )
}

export default AboutPage

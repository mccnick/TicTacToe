import profilePic from '../assets/nick_pfp.jpeg'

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

        <section className="about-tech-stack" aria-labelledby="about-tech-heading">
          <h2 id="about-tech-heading">How it&apos;s made</h2>
          <p>I made this website to show off my sick skillz. It&apos;s built with:</p>
          <ul>
            <li><strong>Frontend:</strong> React, React Router, Vite, and CSS</li>
            <li><strong>Hosting:</strong> Vercel serverless functions</li>
            <li><strong>APIs:</strong> Spotify, Twitch, and Resend</li>
            <li><strong>View counter:</strong> Upstash Redis</li>
          </ul>
        </section>

        <div className="about-interests" aria-label="A few things I enjoy">
          <span>Software Engineering</span>
          <span>VALORANT</span>
          <span>Metalcore Music</span>
          <span>Working out</span>
          <span>Tattoos</span>
          <span>Snowboarding</span>
          <span>Traveling</span>
          <span>College/Pro Sports</span>
        </div>
      </div>
    </section>
  )
}

export default AboutPage

const hobbies = [
  {
    title: 'Gaming',
    description: 'Competitive games, late-night sessions, and sharing the best moments.',
    detail: 'Currently playing VALORANT',
  },
  {
    title: 'Music',
    description: 'Always looking for something new to listen to, from heavy riffs to laid-back playlists.',
    detail: 'Listening on Spotify',
  },
  {
    title: 'Building things',
    description: 'Learning, coding, and turning ideas into small projects.',
    detail: 'Software engineering',
  },
]

function HobbiesPage() {
  return (
    <section className="page-panel">
      <p className="eyebrow">A few things I enjoy</p>
      <h1 className="page-title">Hobbies</h1>
      <p className="page-intro">
        Outside of streaming, these are some of the things I spend my time on.
      </p>

      <div className="hobby-grid">
        {hobbies.map(({ title, description, detail }) => (
          <article className="hobby-card" key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
            <span>{detail}</span>
          </article>
        ))}
      </div>
    </section>
  )
}

export default HobbiesPage

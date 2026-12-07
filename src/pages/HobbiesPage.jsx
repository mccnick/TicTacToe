const hobbies = [
  {
    title: 'Gaming',
    description: 'Mostly competitive FPS games like VALORANT, Arc Raiders, Fortnite, etc.',
  },
  {
    title: 'Music/Playlists',
    description: 'My fav genres are: Metalcore, Nu Metal, Shoegaze, Ambient, Rock, and EDM',
  },
  {
    title: 'Building things',
    description: 'Literally. I built my own PC and desk setup, installed my own custom car stereo system, and much more during my engineering degree.',
  },
  {
    title: 'Tattoos',
    description: 'I have 15 tattoos and counting. I am not a super artistic person, but I do enjoy expressing myself through tattoo artwork. Fun fact, the background angel is tattooed on my arm!',
  }
]

function HobbiesPage() {
  return (
    <section className="page-panel">
      <p className="eyebrow">Some of my</p>
      <h1 className="page-title">Hobbies</h1>
      <p className="page-intro">
        Outside of streaming, of course...
      </p>

      <div className="hobby-grid">
        {hobbies.map(({ title, description }) => (
          <article className="hobby-card" key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
            {/* <span>{detail}</span> */}
            {title === 'Music/Playlists' && (
              <div className="playlist-embed">
                <p className="playlist-link-label">
                  Playlist:{' '}
                  <a
                    href="https://open.spotify.com/playlist/7F5x4y4ohjwDp0TWIWJPtd?si=e7cbe02c409643f0"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Nick&apos;s Favs
                  </a>
                </p>
                <iframe
                  title="Nick's Favs Spotify playlist"
                  src="https://open.spotify.com/embed/playlist/7F5x4y4ohjwDp0TWIWJPtd?utm_source=generator&theme=0&si=63c7b22523c24d4c"
                  width="100%"
                  height="152"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                />
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

export default HobbiesPage

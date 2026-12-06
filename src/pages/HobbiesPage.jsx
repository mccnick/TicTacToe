const hobbies = [
  {
    title: 'Gaming',
    description: 'Mostly competitive FPS games like VALORANT, Arc Raiders, Fortnite, etc.',
  },
  {
    title: 'Music',
    description: 'My fav genres are: Metalcore, Nu Metal, Shoegaze, Ambient, Rock, and EDM',
  },
  {
    title: 'Building things',
    description: 'Literally. I built my own PC and desk setup, installed my own custom car stereo system, and much more during my engineering degree.',
  },
  {
    title: 'Tattoos',
    description: 'I have 15 tattoos and counting. I am not a super artistic person, but I do enjoy expressing myself through tattoo artwork.',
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
        {hobbies.map(({ title, description, detail }) => (
          <article className="hobby-card" key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
            {/* <span>{detail}</span> */}
          </article>
        ))}
      </div>
    </section>
  )
}

export default HobbiesPage

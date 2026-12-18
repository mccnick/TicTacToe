import AsteroidShooter from './AsteroidShooter.jsx'
import Game2048 from './Game2048.jsx'

// Add new games here; `id` must also be allowed in api/arcade-leaderboard.js.
export const GAMES = [
  { id: '2048', title: '2048', blurb: 'SLIDE + MERGE TILES', component: Game2048 },
  { id: 'asteroids', title: 'ASTRO BLASTER', blurb: 'SHOOT THE FALLING ROCKS', component: AsteroidShooter },
]

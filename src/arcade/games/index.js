import AsteroidShooter from './AsteroidShooter.jsx'
import BlockDrop from './BlockDrop.jsx'
import Game2048 from './Game2048.jsx'
import NeonRacer from './NeonRacer.jsx'
import PaddleDuel from './PaddleDuel.jsx'
import Snake from './Snake.jsx'
import Sudoku from './Sudoku.jsx'

// Add new games here; `id` must also be allowed in api/arcade-leaderboard.js.
export const GAMES = [
  { id: '2048', title: '2048', blurb: 'SLIDE + MERGE TILES', component: Game2048 },
  { id: 'asteroids', title: 'ASTRO BLASTER', blurb: 'SHOOT THE FALLING ROCKS', component: AsteroidShooter },
  { id: 'blockdrop', title: 'BLOCK DROP', blurb: 'STACK + CLEAR LINES', component: BlockDrop },
  { id: 'snake', title: 'SNAKE', blurb: 'EAT · GROW · GO FOR GOLD', component: Snake },
  { id: 'neonracer', title: 'NEON RACER', blurb: 'DODGE TRAFFIC · HOLD A BOOST', component: NeonRacer },
  { id: 'paddleduel', title: 'PADDLE DUEL', blurb: 'BEAT THE CPU', component: PaddleDuel },
  { id: 'sudoku', title: 'SUDOKU', blurb: 'EASY · MEDIUM · HARD', component: Sudoku },
]

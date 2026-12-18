import AsteroidShooter from './AsteroidShooter.jsx'
import BlockDrop from './BlockDrop.jsx'
import Game2048 from './Game2048.jsx'
import NeonRacer from './NeonRacer.jsx'
import PaddleDuel from './PaddleDuel.jsx'
import Snake from './Snake.jsx'
import Sudoku from './Sudoku.jsx'

// Add new games here; `id` must also be allowed in api/arcade-leaderboard.js.
export const GAMES = [
  { id: '2048', title: '2048', component: Game2048 },
  { id: 'asteroids', title: 'ASTRO BLASTER', component: AsteroidShooter },
  { id: 'blockdrop', title: 'BLOCK DROP', component: BlockDrop },
  { id: 'snake', title: 'SNAKE', component: Snake },
  { id: 'neonracer', title: 'NEON RACER', component: NeonRacer },
  { id: 'paddleduel', title: 'PADDLE DUEL', component: PaddleDuel },
  { id: 'sudoku', title: 'SUDOKU', component: Sudoku },
]

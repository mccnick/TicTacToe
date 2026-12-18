# Copilot instructions

## Arcade testing (always test locally)

Any change touching the Arcade (`src/arcade/`, `src/pages/ArcadePage.jsx`, or
`api/arcade-leaderboard.js`) must be tested locally before it is considered done:

1. `npm run lint` and `npm run build` must pass.
2. Start the site locally and open `/arcade` in a browser:
   - `npm run dev` for UI-only work (the leaderboard will show "LEADERBOARD
     OFFLINE" because Vite does not serve `/api`).
   - `npm run dev:fullstack` (Vercel CLI, needs `UPSTASH_REDIS_REST_URL` and
     `UPSTASH_REDIS_REST_TOKEN` in `.env.local`) when testing the leaderboard.
3. Walk the full flow: dark screen → **POWER** button (below the controls) →
   spinning-sun loading screen → INSERT CODE screen (the answer is
   `UNLOCK_CODE` in `src/arcade/unlock.js`, any case; check a wrong code, ↓ for
   the hint, and that solving it skips the screen next time; remove
   `blankeyy-arcade-unlocked` from localStorage to see it again) → enter name →
   menu (scroll with up/down, select with A/Enter) → play each game → game over
   → leaderboard → A to replay / B to return to the menu.
4. Check every input method: keyboard (arrows/WASD, Enter/Space/Z = A,
   Esc/Backspace/X = B), on-screen D-pad, joystick, and A/B buttons.
5. Check mobile: use a narrow viewport/device emulation and confirm 2048 swipes,
   Astro Blaster touch-to-steer, Block Drop tap/drag/swipe, Snake swipes,
   Neon Racer/Paddle Duel drag-to-steer, the Sudoku number pad, and that the page does not scroll while playing.
6. Confirm sound effects play (no music) and the SOUND toggle mutes them.

## Arcade conventions

- Games live in `src/arcade/games/` and are registered in
  `src/arcade/games/index.js`. A game receives `{ input, onGameOver }`: subscribe
  to `input.subscribe(button => ...)` for presses (`up`, `down`, `left`,
  `right`, `a`, `b`) and read `input.isHeld(button)` / `input.horizontal()` for
  continuous movement. Call `onGameOver(score)` exactly once (optionally
  `onGameOver(score, heading)` to replace the `GAME OVER` heading, e.g.
  `PUZZLE SOLVED`).
- Sudoku puzzles come from the Dosuku API (`src/arcade/games/sudokuPuzzles.js`),
  which ignores the requested difficulty, so blanks are adjusted to match the
  chosen level; keep the offline generator fallback working.
- Canvas games share helpers in `src/arcade/games/canvasKit.js` (`setupCanvas`,
  `startLoop`, `toCanvasPoint`, `drawBanner`) and use a 256x320 canvas with
  the `arcade-game-canvas arcade-canvas-portrait` classes.
- Every new game id must also be added to `GAMES` in `api/arcade-leaderboard.js`.
- Leaderboards are Upstash Redis sorted sets keyed `arcade:leaderboard:<game>`;
  submitting a name that already exists overwrites its previous score.
- Keep the retro green-CRT look (VT323 font, `--crt-green` palette) and use
  `sfx` from `src/arcade/sound.js` for sound effects. No background music.

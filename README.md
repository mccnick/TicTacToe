# blankeyy portfolio

React + Vite portfolio with Home, About, Socials, Spotify, Arcade, Visualizer, Live, and
Inquiries pages. API routes run as Vercel serverless functions so credentials stay on the
server.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add your Twitch application client ID
   and client secret, Resend API key, inquiry sender address, and Spotify
   credentials.
3. Run `npm run dev:fullstack` and open the local URL printed by Vercel. This
   uses the Vercel CLI (downloaded by `npx`) to serve the frontend and API
   functions together. `npm run dev` starts only the Vite frontend.

The Live page's player, status, and follower count are hardcoded to the
`blankeyy` Twitch channel.

The Spotify page polls the Spotify currently-playing API every 30 seconds. Set
`SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN` in
`.env.local` and in Vercel's environment variables. Create a Spotify developer
app and authorize it with the `user-read-currently-playing` scope to obtain a
refresh token. Keep these values server-side; never add them to frontend code.
The page also displays the supplied Wrapped images from 2026 through 2022 and
the Nick's Favs playlist embed.

The landing page displays a total page-view counter backed by Upstash Redis. Create
a Redis database in Upstash, then set `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN` in `.env.local` and in Vercel's environment
variables. Also set `PAGE_VIEW_HASH_SECRET` to a random secret (for example,
generate one with `openssl rand -hex 32`). The counter records at most one
landing-page view per IP address every 24 hours, using a temporary HMAC hash
rather than storing the raw IP. This is not a count of unique people: visitors
sharing an IP may count as one, and visitors using VPNs or changing networks may
count more than once.

The Arcade page (**Blankeyy's Arcade**) is a retro cabinet: the screen stays dark
until players press the **POWER** button under the controls, a spinning green sun
loads the system, and a free "paywall" asks for a six-letter code hidden in the
site's leetspeak every time the arcade powers on (↓ shows a hint). Players
then enter a name and pick a game from the menu (2048, Astro Blaster,
Block Drop, Snake, Neon Racer, Paddle Duel, and Sudoku). After a game over, the
score is saved to an Upstash Redis leaderboard through `/api/arcade-leaderboard`
using the same `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. Names are
case-insensitive, and submitting an existing name replaces its previous score.
In Astro Blaster, six shots within two seconds trigger a 1.5-second cooldown,
shown by a red ship tip and a `COOLDOWN` warning. Every 20 seconds a level line
descends; when it reaches the ship the level (and rock speed) goes up and a
bonus is awarded. Block Drop is a falling-block line-clearing game (▲ rotate,
▼ soft drop, A hard drop). Sudoku lets players pick Easy/Medium/Hard; puzzles come
from the free [Dosuku API](https://sudoku-api.vercel.app/), with an offline
generator as a fallback. Faster solves on harder levels score more.
Snake speeds up as it grows, and rare golden food is worth bonus points. Neon
Racer is an endless top-down highway: dodge traffic, grab fuel, Shield, and x2
pickups, earn near-miss bonuses, and hold A to boost (it burns fuel faster).
Paddle Duel is first-to-7 against the CPU; winning adds a bonus.
Scores are submitted by the browser, so they are not tamper-proof.

The Visualizer page (`/visualizer`) animates algorithms step by step, with play,
pause, step, scrub, and speed controls. It covers grid pathfinding (BFS, DFS,
Dijkstra, A*, greedy best-first), sorting (bubble, selection, insertion, merge,
quick, heap), weighted graphs (Dijkstra, BFS, DFS, Prim), and data structures
(stack, queue, binary search tree). The header holds the Play button and the
algorithm dropdown, and an Actions menu holds stepping and each view's own commands.
Link straight to a section with `?view=` set to `pathfinding`, `sorting`, `graphs`, or
`structures`, and add `&algorithm=` with an algorithm's `id` to open that one. The code
lives in `src/visualizer/`: each algorithm in the plain `.js` modules returns its full list
of steps up front, and the components only draw the current step.

The Inquiries form sends submissions to `blankeyy_tech@outlook.com` through
Resend. Verify the `blankeyy.com` domain in Resend before using
`inquiries@blankeyy.com` as the sender. Set `RESEND_API_KEY` and
`INQUIRY_FROM_EMAIL` in `.env.local` for local full-stack testing and in the
Vercel project's environment variables for production. The submitter's email
is used as Reply-To.

## Build and deploy

- `npm run build` builds the Vite site into `dist/`.
- `npm run lint` runs Oxlint.
- `npm run deploy` deploys to Vercel after the project is linked with `vercel`.

For production, add `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`,
`RESEND_API_KEY`, `INQUIRY_FROM_EMAIL`, `SPOTIFY_CLIENT_ID`,
`SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`,
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and
`PAGE_VIEW_HASH_SECRET` to the Vercel project's environment variables, then
deploy with `npm run deploy`. Never put credentials in frontend code or commit
them to the repository.

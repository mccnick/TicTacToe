# blankeyy portfolio

React + Vite portfolio with Home, Live, and Hobbies pages. The Twitch API routes
run as Vercel serverless functions so Twitch credentials stay on the server.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add your Twitch application client ID
   and client secret. The channel login defaults to `blankeyy`.
3. Run `npm run dev:fullstack` and open the local URL printed by Vercel. This
   uses the Vercel CLI (downloaded by `npx`) to serve the frontend and API
   functions together. `npm run dev` starts only the Vite frontend.

The Live page embeds the Twitch player and checks stream status and follower
count through `/api/twitch-status` and `/api/twitch-followers`.

## Build and deploy

- `npm run build` builds the Vite site into `dist/`.
- `npm run lint` runs Oxlint.
- `npm run deploy` deploys to Vercel after the project is linked with `vercel`.

For production, add `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, and optionally
`TWITCH_CHANNEL_LOGIN` to the Vercel project's environment variables, then
deploy with `npm run deploy`. Never put Twitch credentials in frontend code or
commit them to the repository.

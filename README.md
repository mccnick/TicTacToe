# blankeyy portfolio

React + Vite portfolio with Home, Live, and Hobbies pages. The Twitch API routes
run as Vercel serverless functions so Twitch credentials stay on the server.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add your Twitch application client ID
   and client secret.
3. Run `npm run dev:fullstack` and open the local URL printed by Vercel. This
   uses the Vercel CLI (downloaded by `npx`) to serve the frontend and API
   functions together. `npm run dev` starts only the Vite frontend.

The Live page is temporarily hardcoded to the `nickeh30` Twitch channel for
testing. Its player, status, and follower count all target the same channel.

## Build and deploy

- `npm run build` builds the Vite site into `dist/`.
- `npm run lint` runs Oxlint.
- `npm run deploy` deploys to Vercel after the project is linked with `vercel`.

For production, add `TWITCH_CLIENT_ID` and `TWITCH_CLIENT_SECRET` to the Vercel
project's environment variables, then deploy with `npm run deploy`. Never put
Twitch credentials in frontend code or commit them to the repository.

# blankeyy portfolio

React + Vite portfolio with Home, About, Socials, Hobbies, Live, and Inquiries
pages. API routes run as Vercel serverless functions so credentials stay on the
server.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and add your Twitch application client ID
   and client secret, Resend API key, and inquiry sender address.
3. Run `npm run dev:fullstack` and open the local URL printed by Vercel. This
   uses the Vercel CLI (downloaded by `npx`) to serve the frontend and API
   functions together. `npm run dev` starts only the Vite frontend.

The Live page's player, status, and follower count are hardcoded to the
`blankeyy` Twitch channel.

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
`RESEND_API_KEY`, and `INQUIRY_FROM_EMAIL` to the Vercel project's environment
variables, then deploy with `npm run deploy`. Never put credentials in
frontend code or commit them to the repository.

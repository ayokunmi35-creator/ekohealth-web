# EkoHealth — shared-backend demo frontend

Next.js, TypeScript and Tailwind. EkoHealth remains hosted on Vercel. All authentication, callback verification, browser session storage, consent and registration business logic live in the shared Go service on Render. Next.js renders pages and forwards a fixed set of server-side requests. No patient database or mock sign-in.

## Configuration

Copy `.env.example` to `.env.local` for local testing. For Vercel set production environment variables `EKOHEALTH_ORIGIN=https://ekohealth-web.vercel.app`, `LAGID_AUTH_ORIGIN=<actual Render HTTPS origin>`, `LAGID_AUTH_CLIENT_ID=ekohealth`, and `LAGID_AUTH_CLIENT_SECRET` (same secret as Go). No `EKOHEALTH_SESSION_SECRET` is required now. Redeploy after changing variables. `npm install; npm test; npm run dev` locally.

See [INTEGRATION.md](INTEGRATION.md) for request mapping. No actual healthcare data.

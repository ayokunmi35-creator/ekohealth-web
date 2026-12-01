# EkoHealth — independent relying service

Fictional healthcare patient portal demonstrating authentication and separately consented profile autofill with LagID Auth. No real healthcare or resident data, no direct registry access, no mock authentication, no database. The website renders even when integration is unconfigured, but the sign-in button is disabled and the auth endpoints return 503.

## Run locally (Node.js 22+)

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. For local development only, the Go API may run at http://localhost:8080. Set two independent high-entropy secrets (generate locally, never share in chat or commit):

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run twice, once for the client secret registered with LagID Auth, once for the cookie encryption key. See INTEGRATION.md. Use only authorised synthetic sandbox identities. No sign-in bypass exists. Browser sessions expire after 30 minutes; sign-out deletes cookies, not the central mobile session. Registration lasts for the browser session only.

## Vercel

Create or import a new Next.js project from this directory. Set Node 22 and the five environment variables from `.env.example` via project settings. Use the exact assigned EkoHealth HTTPS origin and separately hosted Go API HTTPS origin; no trailing slashes. Register the exact `/callback` URL with the Go backend. Keep `.env.local` private; redeploy after setting env vars. No paid addons or database required. Hobby is only for eligible personal/noncommercial usage.

## Checks

`npm test` runs dependency-free protocol tests. `npm run typecheck` and `npm run build` require dependencies. Perform end-to-end tests with the real Go API before presenting. See INTEGRATION.md for exact wire formats. This is a limited OAuth-inspired confidential client, not a certified OIDC implementation. Offline mode is handled by the central portal, not this website. No profile data may be disclosed from offline login.

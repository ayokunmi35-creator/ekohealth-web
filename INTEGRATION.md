# EkoHealth shared-backend integration

This replaces the earlier Next.js-managed session design. The unchanged mobile contract and QR/OCRA portal stay on Go; EkoHealth remains on Vercel. Go stores all browser sessions and registration data in memory. The browser only sees opaque HTTP-only SameSite=Lax cookies scoped to EkoHealth. On Vercel, the Next.js server sends Basic authentication using the shared EkoHealth client secret, forwards only two named cookies, validates same-origin POSTs, and permits redirects only to the configured EkoHealth root or the Go `/authorize` portal. No direct browser-to-API CORS requests.

| Browser route | Go route | Method |
|---|---|---|
| /auth/start | /api/ekohealth/auth/start | POST form scope=login or profile |
| /callback | /api/ekohealth/callback | GET code/state or error/state |
| SSR page render | /api/ekohealth/session | GET |
| /register | /api/ekohealth/register | POST form full_name,date_of_birth,email,phone_number |
| /logout | /api/ekohealth/logout | POST |

Every Go EkoHealth route requires Basic credentials `ekohealth:<shared-secret>`; POSTs additionally require exact EkoHealth Origin. The Go server creates the state and PKCE verifier; on callback validates state, scope, browser binding, code expiry, PKCE and device, and consumes the one-time code. Login creates a subject-only session. Profile consent requires an active browser session and matching subject, then returns only the four approved fields. Registration edits are synthetic user-provided values. Sessions expire after 30 minutes and are revoked when the single provisioned device is revoked. Logout clears session and flow cookies, not mobile credentials. The callback is `https://ekohealth-web.vercel.app/callback`. The existing `/authorize` and `/token` protocol remains supported for a separate confidential relying party integration; `/api/ekohealth/*` is the narrow shared-backend path.

The website cannot authenticate until the Go service is reachable and both servers share the same client secret. Set environment values from `.env.example`; no browser session encryption key is needed on Vercel. This is a restricted synthetic-only prototype, not production OAuth/OIDC.

# EkoHealth ↔ LagID Auth integration contract

This supplements the existing Android BACKEND-CONTRACT.md at https://github.com/ayokunmi35-creator/Lag_ID_auth/blob/main/BACKEND-CONTRACT.md. No mobile API routes are changed. EkoHealth is a confidential server-side client. The Go backend/central browser portal is independently implemented by the backend owner. This is a small OAuth-inspired protocol for authorised synthetic data, not a certified OAuth or OIDC implementation.

## 1. Registration and environment

Register client ID `ekohealth`, service display name `EkoHealth`, exact callback `https://<ekohealth-origin>/callback`, independent random client secret, allowed scopes `login` and `profile`, purpose `Patient portal sign-in` and `Patient registration autofill` respectively. Profile may request only `full_name`, `date_of_birth`, `email`, `phone_number`. Login must request no attributes. Store secret securely on both servers, not in frontend source. EkoHealth has its own independent 32-byte hex cookie key. All origins are exact scheme+host+port, no trailing slash. Production must use HTTPS. EkoHealth's Vercel functions need network access to the Go API; localhost is not reachable from Vercel. No tunnel or Go deployment is included.

## 2. Start a browser flow

EkoHealth sends browser HTTP 303 to the Go server:

```
GET /authorize?response_type=code&client_id=ekohealth&redirect_uri=<encoded exact callback>&state=<random base64url>&code_challenge=<S256 base64url>&code_challenge_method=S256&scope=login
```

Profile request repeats with `scope=profile` from an authenticated EkoHealth browser session. EkoHealth stores a 5-minute AES-256-GCM encrypted, HTTP-only, SameSite=Lax flow cookie containing state, PKCE verifier, scope and (for profile) current session ID and subject. The PKCE verifier is 32 random bytes encoded base64url (43 characters); SHA256 ASCII verifier then base64url for challenge. Go validates exact registered callback, client, scope, response type and PKCE challenge. Never redirect to an unvalidated callback. Bind immutable service metadata, browser session, requested scope, selected authorised resident and challenge to a random server-side flow. The central portal determines which resident may authorize. A login QR may be tied to a selected authorised LagID; never treat LagID as authentication. Profile requests require the user to authenticate/consent again; the returned pairwise subject must match the signed-in EkoHealth subject. Prefer binding the same resident on the central portal as well; EkoHealth rejects mismatches.

## 3. Central portal: online QR / offline code

The Go service creates a 24-byte opaque request ID (48 lowercase hex chars), then renders a QR encoding `lagidauth://approve?request=<id>`. It is not a URL to the registry and contains no personal information. The Android app reads it through existing `/api/consent/requests/{id}`, `/challenge`, `/decision` routes. The portal waits on server-side request state (its status polling routes are your implementation choice), confirms request belongs to the same browser flow, and issues a one-use authorization code ONLY after a valid approval. Denial must not issue a code. Require short expiry, no replay and one redemption. The portal may additionally offer an offline option for `login` only: browser supplies authorised LagID and provisioned device code, server produces a fresh 6-digit challenge bound to browser/service/device, phone computes OCRA locally after device authentication, browser submits response, server checks independently and issues a code only after valid proof. 2-minute challenge expiry, at most 3 tries, rate-limiting, one-use and no challenge reuse per key. No offline profile sharing. Go never trusts client status or returns profile details to EkoHealth before consent. Refer to the Android contract for HMAC and OCRA byte formatting.

## 4. Callback

After success, Go redirects the browser to the exact callback:

```
GET https://<ekohealth-origin>/callback?code=<one-use opaque code>&state=<original state>
```

Code must be URL-safe ASCII (`A-Z a-z 0-9 . _ ~ -`), 1–512 characters, high entropy, short-lived (suggest 60 seconds). Bind it to client ID, redirect URI, PKCE challenge, scope, subject, granted attributes and approved flow. On user denial return `?error=access_denied&state=<original state>`; use generic errors for other safe failures. Do not put profile values or tokens in URLs. EkoHealth checks the flow cookie, expiry, exact state and (profile) existing session binding, then exchanges the code from the Vercel server. It clears the flow cookie after success/failure; stale callbacks fail closed. Callback does not trust unvalidated query details. Concurrent browser flows are intentionally single-slot: starting another flow supersedes the previous one.

## 5. Server-to-server exchange

```
POST /token
Authorization: Basic base64(ekohealth:<registered secret>)
Content-Type: application/x-www-form-urlencoded
Accept: application/json

grant_type=authorization_code&code=<code>&redirect_uri=<exact callback>&code_verifier=<original verifier>
```

Validate client credentials with constant-time comparison, code expiry, exact callback, PKCE S256 and atomic single-use consumption. Return direct JSON, HTTP 200, `Cache-Control: no-store`. No redirects, no access tokens needed by this narrow demo. Do not send data wrapped in `data`.

Login response (no `identity` key even if null):

```json
{"subject":"<opaque stable pairwise EkoHealth subject>","scope":"login"}
```

Profile response (same subject, only approved fields; values below are placeholders):

```json
{"subject":"<same opaque subject>","scope":"profile","identity":{"full_name":"<synthetic name>","date_of_birth":"YYYY-MM-DD","email":"<synthetic email>","phone_number":"<synthetic phone>"}}
```

Subject must be a nonempty string <=128 characters, stable for a resident+client, not raw LagID/NIN. Use independent pairwise subject mapping or keyed derivation per relying service. Return only allowed approved identity attributes (subset permitted, omit unapproved ones); values must be strings, max name 160, email 254, phone/date 40, no control characters. Dates ISO YYYY-MM-DD. No actual resident contact details, NIN, address, medical data, registry images or raw registry responses. Invalid responses, subject mismatch, unexpected attributes, wrong scope or non-2xx fail closed. EkoHealth never contacts the registry directly.

## 6. EkoHealth session and data lifecycle

EkoHealth encrypts short-lived browser session cookies with AES-256-GCM and purpose separation; HTTP-only, SameSite=Lax, Secure on deployed HTTPS. Session expiry 30 minutes. Login contains only pairwise subject and random session ID. Profile response populates approved fields; missing fields can be manually entered after consent, edits are user-provided, not registry verified. Completing registration validates form fields and stores temporary registration in the same encrypted cookie, not a patient database. No medical data. Sign-out clears cookies; existing central mobile session is not revoked. Stateless cookie sessions cannot instantly revoke a stolen copy before expiry; use real revocable sessions for production. POST actions check exact Origin. No fallback accounts, no fake approvals, no production identity proof. Limit logs and never include codes, secrets or PII.

## 7. Test checklist

- Unconfigured deployment shows status and disabled sign-in; direct POST returns 503.
- Valid online login produces only a subject. No profile fields on dashboard until a second request.
- Denial, expiry, state mismatch, code replay, invalid PKCE, wrong client secret, wrong callback all fail.
- Profile response for a different subject or unexpected field fails; no new identity values saved.
- Partial consent fills only returned fields; registration requires valid fields and clearly temporary data.
- Offline login with phone disconnected succeeds only after correct server-side OCRA proof; no profile consent offline.
- Sign-out clears browser session; expired cookie cannot reopen dashboard. Test exact deployed origin and callback.

Configure the separately hosted Go server and central portal before running these end-to-end tests. No Go backend implementation is included here.

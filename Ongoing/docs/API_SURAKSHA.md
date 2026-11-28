# SurakshaSetu API (shared by web + mobile)

Base URL: your web origin (local `http://127.0.0.1:3000` or LAN / HTTPS deploy).  
All JSON. Mobile sends `Authorization: Bearer <access_token>`. Web also uses the `sb-access-token` cookie.

## Auth

### `POST /api/suraksha/session`
Body: `{ "email": "<email or demo username>", "password": "..." }`  
Success: `{ ok, role, name, username, home, access_token, refresh_token?, expires_in? }`  
Local demo users always return `access_token` (HMAC `local.*`).

### `GET /api/suraksha/session`
Returns `{ ok, user }` for the current Bearer/cookie session.

### `DELETE /api/suraksha/session`
Clears cookies / ends session.

### `POST /api/suraksha/register`
Citizen signup via Supabase when configured. May return `needsConfirmation: true`.

## Reports

### `GET /api/suraksha/reports`
Citizen/patrol: own reports. Reviewer/supervisor/admin: all reports.

### `POST /api/suraksha/reports`
Citizen/admin. Body fields: `category`, `when` (`now`|`past`), `occurred_at`, `description`, `lat`, `lon`, `client_id`.  
Idempotent on `(owner_id, client_id)`. Location must be inside the Karnataka bounds used by Module 1.

### `PATCH /api/suraksha/reports`
Reviewer/supervisor/admin. Body: `{ id, status, reason? }`.  
Transitions: `submitted → under_review|flagged`; `under_review → verified|flagged`; `flagged → under_review`.  
`flagged` requires `reason` (≥ 3 chars).

## Other Suraksha routes

| Method | Path | Notes |
|--------|------|-------|
| GET/POST/PATCH | `/api/suraksha/sos` | SOS alerts (dispatch simulated) |
| GET/POST/PATCH | `/api/suraksha/lights` | Streetlight tickets |
| GET/POST/PATCH | `/api/suraksha/tasks` | Patrol tasks |
| GET | `/api/suraksha/inbox` | Notices + overview counts |
| GET | `/api/suraksha/analysis/:name` | Module 1 analysis artifacts |
| GET/POST | `/api/suraksha/analysis/refresh` | Queue analysis refresh |
| GET | `/api/suraksha/exports` | Export bundles |

CORS for `/api/suraksha/*` is enabled in `web/src/proxy.ts` for Expo web / device origins.

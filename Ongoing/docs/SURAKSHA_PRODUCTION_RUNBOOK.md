# SurakshaSetu production-shaped MVP runbook

## Safety language (unchanged)

- Call **112** for immediate danger.
- In-app SOS is **not** live CAD / radio dispatch.
- Risk Alerts are **aggregate** area notices, not individual rescue tickets.

## Architecture

- **Source of truth:** Supabase Postgres ops tables (`incidents`, `sos_events`, `patrol_tasks`, …) when `SUPABASE_SERVICE_ROLE_KEY` is set.
- **API:** Next.js `/api/suraksha/*` (unchanged paths). Server uses the service role.
- **Realtime:** Clients subscribe to Postgres changes; demo HMAC sessions fall back to polling.
- **Mobile:** Expo exposes **Citizen + Patrol only**. Other roles use the web console (`/web-admin` on mobile).
- **Analysis:** `Module1_Analysis/pipeline.py` reads verified incidents from Postgres (REST) when credentials exist, else JSON file. Refresh writes layers under `web/public/data/analysis` and records `analysis_runs`.
- **Nearest SOS:** haversine over on-duty units with `last_latitude`/`last_longitude` (depot seed or duty GPS). Optional public **OSRM** ETA on the task note. Still **in-app only** — not CAD/112.
- **Maps:** Leaflet + OpenStreetMap tiles; Nominatim reverse geocode for place labels.
- **Verified reports:** auto-create a patrol follow-up task for the nearest available unit when coords exist.

## Environment

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | web + mobile | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` | web / mobile | Realtime + client auth |
| `SUPABASE_SERVICE_ROLE_KEY` | web server / Vercel | Ops repository + import |
| `SURAKSHA_DEMO_AUTH=1` | web | Allow demo HMAC accounts |
| `EXPO_PUBLIC_API_BASE_URL` | mobile | Points at deployed or local API |

On Vercel production, leave `SURAKSHA_DEMO_AUTH` unset or `0` unless you intentionally want booth accounts.

## Migrations

Apply SQL under `Ongoing/web/supabase/migrations/` (ops schema + authority Realtime SELECT policies). Service role bypasses RLS for the API.

## One-shot JSON import

```bash
# signed in as admin
curl -X POST "$API/api/suraksha/import" -H "Authorization: Bearer $TOKEN"
```

Imports legacy `suraksha-store.json` / workflow blob when relational tables are empty.

## Checks

```bash
cd Ongoing/web
node scripts/check-rbac.mjs
node scripts/check-nearest.mjs
# with API running:
node scripts/e2e-vertical-slice.mjs http://127.0.0.1:3000

cd Ongoing/mobile
node scripts/check-homeFor.mjs
```

## Deploy sketch

1. Set Vercel env: Supabase URL, anon, **service role**, `SURAKSHA_DEMO_AUTH` as needed.
2. Point mobile `EXPO_PUBLIC_API_BASE_URL` at the Vercel API host.
3. Set Expo Supabase URL/anon for Realtime.
4. For analysis on a machine with Python: export the same Supabase URL + service role, then run `python3 Module1_Analysis/pipeline.py` (or trigger `/api/suraksha/analysis/refresh`).

# SafeHer / SurakshaSetu Mobile (Expo)

Full-role mobile companion for the Suraksha web app. Talks to `/api/suraksha/*` with Bearer tokens.

## Setup

```bash
cp .env.example .env
# Set EXPO_PUBLIC_API_BASE_URL to the running web app
# Example (device on same Wi-Fi): http://192.168.1.10:3000
npm install
npx expo start
```

Start the web app first (`Ongoing/web`) so login, reports, SOS, lights, and tasks work.

## Roles / shells

| Role | Mobile home |
|---|---|
| public | Citizen tabs — Home, Report, Map, SOS, More |
| supervisor / reviewer | Authority tabs — Overview, Incidents, Alerts, Map, More |
| patrol | Patrol task list |
| municipal | Municipal lights queue |
| admin | Authority tabs (Admin analytics via More) |

## Citizen extras

Incident + streetlight report stacks, my-reports, notifications, profile, resources, community, emergency, about, citizen/authority demos.

## Auth smoke check

With the web app running and a known user:

```bash
npm run check:bearer
# or: node scripts/smoke-bearer.mjs
```

Set `SMOKE_EMAIL` / `SMOKE_PASSWORD` (or `SURAKSHA_EMAIL` / `SURAKSHA_PASSWORD`) and optional `API_BASE_URL`.

See [docs/QA_MATRIX.md](docs/QA_MATRIX.md) for the full role checklist.

## Role QA matrix

| Role | Sign-in mode | Lands on | Smoke |
|---|---|---|---|
| public | User Login | Citizen tabs | report + SOS + my-reports |
| supervisor / reviewer | Authority Login | Authority tabs | incidents PATCH + alerts |
| patrol | Authority Login | Patrol list | advance task status |
| municipal | Authority Login | Municipal lights | advance light status |
| admin | Authority Login | Admin tabs | hotspots + open authority ops |

## Expo notes

- Use `npx expo install <pkg>` for native deps (SDK 54).
- Maps use WebView + Leaflet (no Google Maps key).
- Tokens live in SecureStore; API calls send `Authorization: Bearer …`.
- Android emulator: `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000`
- Physical device: use your computer's LAN IP, not `127.0.0.1`.

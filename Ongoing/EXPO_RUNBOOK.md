# SurakshaSetu — Project Expo Runbook

Canonical project path: `/Users/anushak/Projects/3rd Semester/Ongoing`  
(Do not use the old Documents copy.)

## Demo accounts (local HMAC — offline-capable)

| Role | Username | Password | Home |
|------|----------|----------|------|
| Citizen | `citizen` | `suraksha-demo` | `/` |
| Reviewer | `reviewer` | `suraksha-demo` | `/authority` |
| Supervisor | `supervisor` | `suraksha-demo` | `/authority` |
| Admin | `admin` | `suraksha-demo` | `/admin` |
| Patrol | `patrol` | `suraksha-demo` | `/patrol` |
| Municipal | `municipal` | `suraksha-demo` | `/municipal` |

These are **local demonstration accounts**. They work even when Supabase email confirm is rate-limited.

## Local demo (recommended for expo booth)

Production `web/data/suraksha-store.json` hash must stay  
`5785b6bea07067887e96dc50db4991784d4209eb73ddfdc67fc643d32715f4dc`.  
Always use an isolated store for demos.

```bash
cd "/Users/anushak/Projects/3rd Semester/Ongoing/web"
npm run seed:expo-demo
# Terminal A — bind all interfaces so a phone can reach the API
SURAKSHA_STORE=/tmp/suraksha-expo-demo.json SURAKSHA_NOTIFY=mock npm run dev:lan

# Terminal B — mobile (Expo)
cd "/Users/anushak/Projects/3rd Semester/Ongoing/mobile"
# On the same Mac browser:
# EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:3000
# On a physical Android phone (same Wi‑Fi), set your Mac LAN IP, e.g.:
# EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:3000
npx expo start --web --port 8081
# or: npx expo start --port 8081
```

### 60-second booth script

1. Open web → login as `citizen` / `suraksha-demo` → Report incident → My reports.  
2. Logout → login as `reviewer` / `suraksha-demo` → Incident Management → under review → Verify (or Flag with reason).  
3. Open mobile (Expo) → login as `citizen` → My reports shows the updated status.  
4. Authority map / intelligence: show **reported-incident concentrations**, not crime predictions.

## Environment variables you may need

### Web (`web/.env.local`)

| Variable | Required? | Purpose |
|----------|-----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | For cloud signup | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For cloud signup | Anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Shared rate-limit RPC (memory fallback exists) |
| `SURAKSHA_STORE` | Demo | Path to isolated JSON store |
| `SURAKSHA_NOTIFY` | Demo | Set `mock` — no real SMS |
| `SURAKSHA_SECRET` | Optional | HMAC secret for local sessions |

### Mobile (`mobile/.env`)

| Variable | Required? | Purpose |
|----------|-----------|---------|
| `EXPO_PUBLIC_API_BASE_URL` | Yes | Base URL of the web app (no trailing slash) |

## E2E check (Bearer / mobile-style)

With the web server running on port 3000:

```bash
cd "/Users/anushak/Projects/3rd Semester/Ongoing/web"
npm run test:e2e-bearer
```

## Android APK (Expo)

Requires Android SDK / EAS. From `mobile/`:

```bash
# Preview APK via EAS (needs Expo account + `eas login`)
npx eas-cli build -p android --profile preview

# Or local release build (needs Android Studio SDK):
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

Before building, set `EXPO_PUBLIC_API_BASE_URL` to your **deployed HTTPS** web URL (not localhost).

## Web deployment (do not run without explicit approval)

1. Host the Next.js app (Vercel or Node host).  
2. Set env vars above (Supabase + `SURAKSHA_STORE` or hosted volume / Blob if you move off local JSON).  
3. Point mobile `EXPO_PUBLIC_API_BASE_URL` at the public HTTPS origin.  
4. Confirm CORS/proxy allows the mobile origin (see `web/src/proxy.ts`).

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Mobile: “no access token” | Restart web after latest `http.ts` (local login returns `access_token`) |
| Phone cannot reach API | Use `npm run dev:lan` + LAN IP in mobile `.env` |
| Signup 503 / email quota | Use local demo users, or disable Confirm email in Supabase Auth |
| Rate limit unavailable | Memory fallback is enabled; optional: add service role key |
| Wrong / empty analytics | Re-seed `/tmp/suraksha-expo-demo.json` and restart with `SURAKSHA_STORE` |
| Production store changed | Restore from git; hash must match the value above |

## Honesty labels

- Hotspots / charts from this store are **reported-incident concentrations** for demonstration.  
- Synthetic rows are tagged `[DEMO DATA]` in descriptions/notes.  
- Dispatch / SMS / municipal referral paths are **simulated** unless a real notify integration is configured.

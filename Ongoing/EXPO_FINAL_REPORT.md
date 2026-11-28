# SurakshaSetu — Expo readiness report

Generated for the inter-college project expo. Canonical tree:  
`/Users/anushak/Projects/3rd Semester/Ongoing` (not the Documents copy).

---

## 1. Existing architecture discovered

| Layer | Stack |
|-------|--------|
| Web | Next.js 16 (App Router), React 19, Leaflet + Recharts, Tailwind |
| Mobile | Expo ~54 / Expo Router, SecureStore (AsyncStorage on web) |
| Backend | Next.js Route Handlers under `/api/suraksha/*` |
| Persistence | Suraksha JSON store (`SURAKSHA_STORE` or `web/data/suraksha-store.json`) |
| Auth | Dual: local HMAC demo users (`local.*` Bearer) + Supabase email when configured |
| Analytics | Module1_Analysis Python pipeline + `/api/suraksha/analysis/*` |
| Roles | `public`, `supervisor`, `reviewer`, `patrol`, `municipal`, `admin` |

Web and mobile share the **same** API and store. Mobile never uses a separate dataset.

Production store SHA-256 (must not change during demos):  
`5785b6bea07067887e96dc50db4991784d4209eb73ddfdc67fc643d32715f4dc`

---

## 2. Web features completed / verified

- Citizen register (Supabase), login/logout (local + Supabase), profile, dashboard  
- Incident report form, categories, date/time, location, description  
- My Reports + status pills  
- Authority login + RBAC (proxy admin gate; API role checks)  
- Incident Management: search, status/category/date filters, under review → verify, flag with reason  
- Overview stats, hotspot map, temporal/district analysis pages (reported concentrations, not predictions)  
- Isolated expo demo store seed (`npm run seed:expo-demo`)  
- `npm run dev:lan` binds `0.0.0.0` for phone demos  

---

## 3. Mobile features completed / verified

- Login/logout with Bearer `access_token` (critical fix for local demo accounts)  
- Token storage: SecureStore on device, AsyncStorage fallback on Expo web  
- Home tabs, incident report (`occurred_at` + unique `client_id`), GPS with null fallback  
- My Reports reflects authority status updates  
- Profile + logout  
- Demo username/password hints on login screen  

---

## 4. Backend / database changes

- `loginResponse` now returns `access_token` for local demo users (mobile Bearer)  
- Rate limit: Postgres RPC when available, **in-memory fallback** for offline/misconfigured demos  
- Seed script writes **only** to `/tmp/suraksha-expo-demo.json` (never production file)  
- Authority UI review buttons match allowed status transitions  
- `suraksha-check.ts` updated to `authenticateLocal`  

No evidence-upload pipeline was invented — existing architecture does not store media blobs.

---

## 5. How web and mobile communicate

1. Mobile `EXPO_PUBLIC_API_BASE_URL` → Next origin  
2. `POST /api/suraksha/session` → `access_token`  
3. Subsequent calls: `Authorization: Bearer …`  
4. CORS via `web/src/proxy.ts`  
5. Both read/write the same `SURAKSHA_STORE` JSON  

---

## 6. Incident reporting and verification

Citizen creates report → `status: submitted` → notices to supervisor/reviewer.  
Authority: `submitted → under_review → verified`, or `flagged` with reason.  
Citizen My Reports (web + mobile) reloads the same rows and shows the new status.

---

## 7. Hotspot identification and analytics

Module 1 / analysis APIs aggregate **eligible reported incidents** into geographic concentrations and charts.  
UI copy distinguishes reported hotspots from predictions.  
Demo seed labels rows `[DEMO DATA]` / `synthetic_demonstration_data`.  
Do not present synthetic concentrations as verified crime forecasts.

---

## 8. Tests executed

| Test | Result |
|------|--------|
| `npm run test:e2e-bearer` (invalid login, create, duplicate client_id, authority see, citizen cannot review, verify, flag, citizen sees status) | **PASS** |
| `npx tsx scripts/suraksha-check.ts` (domain + store transitions on temp store) | **PASS** (after `authenticateLocal` fix) |
| Production store hash after demo seed / E2E | **Unchanged** |
| `GET /api/suraksha/analysis/summary` | **200** |

---

## 9. Remaining limitations

- Evidence photo upload not in architecture (text + coords only)  
- SOS / patrol / municipal notify paths are **simulated** (`SURAKSHA_NOTIFY=mock`)  
- Supabase email-confirm quota can block new cloud signups; use local demo users for booth  
- APK not built in this session (needs Expo/EAS login + Android SDK); instructions in runbook  
- Analysis refresh may need Python Module1 env for fresh hotspot regeneration  
- Workspace Cursor folder may still open Documents — always run from **Projects** path  

---

## 10. Exact local commands

```bash
cd "/Users/anushak/Projects/3rd Semester/Ongoing/web"
npm run seed:expo-demo
SURAKSHA_STORE=/tmp/suraksha-expo-demo.json SURAKSHA_NOTIFY=mock npm run dev:lan

cd "/Users/anushak/Projects/3rd Semester/Ongoing/mobile"
# Mac browser:
# echo 'EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:3000' > .env
# Phone on Wi‑Fi (example LAN IP from this machine: 10.171.158.162):
# echo 'EXPO_PUBLIC_API_BASE_URL=http://10.171.158.162:3000' > .env
npx expo start --port 8081
```

Demo logins: `citizen` / `reviewer` — password `suraksha-demo`.

---

## 11. Deploy web + backend (needs your approval + secrets)

1. Provide: Supabase URL/anon (optional service role), hosting account (e.g. Vercel), durable store strategy if leaving local JSON.  
2. Set env vars from `EXPO_RUNBOOK.md`.  
3. Deploy Next.js; confirm HTTPS `/api/suraksha/session` works.  
4. Point mobile `EXPO_PUBLIC_API_BASE_URL` at that HTTPS origin.  
**Not deployed in this session** (per your rule).

---

## 12. Android APK steps

```bash
cd "/Users/anushak/Projects/3rd Semester/Ongoing/mobile"
# Set production API URL in .env first
npx eas-cli login
npx eas-cli build -p android --profile preview
# Install the downloaded APK on the device
```

Or local: `npx expo prebuild -p android` then `./gradlew assembleRelease`.

---

## 13. Credentials / env you must provide

| Item | Who provides |
|------|----------------|
| Local demo passwords already in `DEMO_USERS` | Built-in (`suraksha-demo`) — booth use only |
| `NEXT_PUBLIC_SUPABASE_*` | Your Supabase project (for cloud signup) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional; rate-limit RPC |
| Hosting / domain / Vercel token | You, when approving deploy |
| Expo account for EAS APK | You |
| Confirm-email off in Supabase Auth | You (dashboard), if signup emails are rate-limited |

See also: `EXPO_RUNBOOK.md`, `docs/API_SURAKSHA.md`.

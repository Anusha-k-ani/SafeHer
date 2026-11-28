# SurakshaSetu — Backend completion & E2E report

**Canonical path:** `/Users/anushak/Projects/3rd Semester/Ongoing`  
**Date:** 2026-11-28  
**Architecture note:** Operational workflow is the authenticated Suraksha JSON store (`SURAKSHA_STORE`) + Module 1 Python pipeline. Supabase is optional for cloud auth/profiles; expo booth uses local HMAC demo accounts. No database truncate/reset was performed.

---

## 1. Backend features implemented

- Idempotent **in-app notifications** with statuses `created|pending|delivered|read|failed` (delivered/read used in practice), `event_key` dedupe, kinds, unread counts, mark-read / mark-all-read.
- Authority fan-out for new incidents, SOS, streetlights, risk alerts (demo authority user IDs).
- **Report messaging** (citizen ↔ reviewing authorities) with access control and notification on new messages.
- **Risk Alert area subscriptions** for citizens; analysis completion syncs Risk Alert notices to authorities + matching subscribers.
- SOS **reviewer acknowledge/resolve** aligned with UI permissions (assignment remains supervisor-only).
- Analysis refresh still queues Module 1; on success calls `syncRiskAlertNoticesFromAnalysis()`.

## 2. Database / store changes

No destructive Supabase migrations applied to shared data.

**Operational store schema extensions** (JSON file, backward-compatible load migration):

| Collection | Change |
| --- | --- |
| `notices` | `status`, `kind`, `event_key`, `related_id`, `read_at`; `delivery` = `in_app_only` |
| `messages` | new |
| `risk_subscriptions` | new |

Legacy notices are normalized on read.

## 3. APIs created or modified

| Route | Change |
| --- | --- |
| `GET/PATCH /api/suraksha/inbox` | unread_count; mark_read / mark_all_read |
| `GET/POST /api/suraksha/messages` | new |
| `GET/POST/DELETE /api/suraksha/subscriptions` | new |
| Store helpers | notify dedupe, messaging, subscriptions, risk alert sync |
| `advanceSos` | reviewers may acknowledge/resolve/cancel |

Existing reports/SOS/analysis/map contracts preserved.

## 4. Web & mobile integrations

- Web `/notifications` — unread + mark read
- Web incident boards + My reports — `ReportMessages`
- Authority shell bell → `/notifications`
- Mobile notifications — mark read / mark all
- Mobile My reports — message threads
- Mobile Alerts — area subscriptions
- Mobile SOS emergency screen (prior UI) unchanged disclaimer

## 5. Security / authorization fixes

- Citizen cannot review reports (**PASS** in E2E)
- Other citizen cannot read another report’s messages (**PASS**)
- Unauthenticated reports/map ops gated (**PASS**)
- Invalid token / bad login (**PASS**)
- Reviewer SOS acknowledge allowed; unit assign still supervisor-only

## 6. Automated tests

- `npm run test:e2e-bearer` — existing create/review/flag path
- `npm run test:e2e-full` — Tests A–H coverage (incident, flag, SOS, notifications, messaging, subscriptions/alerts, map APIs, security)

## 7. Commands executed & results

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` (web) | **PASS** |
| `npx tsc --noEmit` (mobile) | **PASS** |
| `npm run seed:expo-demo` + `SURAKSHA_STORE=/tmp/suraksha-expo-demo.json npm run dev` | **PASS** (server up) |
| `npm run test:e2e-bearer` | **PASS** |
| `npm run test:e2e-full` | **PASS** (after SOS permission fix) |
| ESLint on new/changed API/store files | **PASS** |
| Next production build (prior session) | **PASS** |
| Mobile Expo APK / device UI click-through | **NOT TESTED** this session |
| Paid SMS / live 112 dispatch | **BLOCKED** (intentionally not implemented) |

## 8. End-to-end workflows

| Workflow | Status |
| --- | --- |
| A Incident submit → authority notify → verify → citizen status | **PASS** |
| B Flagged incident | **PASS** |
| C In-app SOS create/dedupe/authority/ack | **PASS** |
| D Notifications unread + mark read persist | **PASS** |
| E Messaging + access control | **PASS** |
| F Subscriptions + alerts API + refresh queued | **PASS** |
| G Map layer APIs + auth | **PASS** |
| H Security (token/login/unauthorized) | **PASS** |
| Verified row → hotspot cell visible after pipeline finish | **PASS** if Module 1 completes (refresh returns `running` then `completed`; depends on local Python) — refresh **queued successfully** in E2E |

## 9. Failures found & fixed

- **FAIL then fixed:** Reviewer SOS acknowledge returned “Not allowed.” Root cause: `advanceSos` required `canCommandPatrol` only. Fixed to allow `canReviewIncidents` for acknowledge/resolve/cancel.

## 10. Remaining gaps / external dependencies

1. No real police radio / SMS / automatic 112 call (by design).
2. No police/hospital POI dataset.
3. No live patrol GPS.
4. No FCM/APNs push (in-app only).
5. Module 1 needs working `python3` + pipeline deps for hotspot regeneration.
6. Attachments/binary uploads not in current report model.
7. Supabase cloud signup optional; expo uses local demo accounts.

## 11. Start locally (expo booth)

```bash
cd "/Users/anushak/Projects/3rd Semester/Ongoing/web"
npm run seed:expo-demo
SURAKSHA_STORE=/tmp/suraksha-expo-demo.json SURAKSHA_NOTIFY=mock npm run dev:lan

cd "/Users/anushak/Projects/3rd Semester/Ongoing/mobile"
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:3000 npx expo start --web --port 8081
# Phone on LAN: use http://<mac-lan-ip>:3000
```

Demo logins: `citizen` / `reviewer` / `supervisor` — password `suraksha-demo`.

## 12. Expo demo script

1. Citizen login → Report incident with location → My reports.
2. Reviewer login → Incident Management → Under review → Verify → open Messages and reply.
3. Citizen → Notifications (status + message) → My reports shows verified + reply.
4. Overview → Refresh analysis → Safety Map / Hotspot Analysis (verified-only clustering honesty).
5. Citizen → Alerts → subscribe district → Emergency: Call 112 (dialer) + In-app SOS (disclaimer visible).
6. Reviewer → Risk Alerts & SOS tabs → acknowledge SOS → Notifications bell.

**Honesty line for judges:** SurakshaSetu records in-app reports and Risk Alerts. It does not dispatch police, send SMS, or replace emergency services.

# Authority Dashboard — Usability Improvement Report

**Path:** `/Users/anushak/Projects/3rd Semester/Ongoing`  
**Date:** 2026-11-28  
**Plan:** `docs/AUTHORITY_DASHBOARD_PLAN.md`

## 1. Recommended final structure

| Section | Route | Notes |
| --- | --- | --- |
| Dashboard | `/authority` | Needs-attention panel + metric cards |
| Reports | `/authority/incidents` | Citizen incident review |
| Emergency Reports | `/authority/alerts?view=sos` | In-app SOS only |
| Safety Map | `/authority/map` | Existing Leaflet map |
| Risk Alerts | `/authority/alerts?view=risk` | Module 1 analysis alerts |
| Assignments | `/authority/patrol` or `/patrol` | Role-dependent |
| Notifications | `/notifications` | Inbox notices with links |
| Analytics / Exports | `/authority/intelligence`, `/authority/exports` | Existing analysis + exports |
| Settings & Help | `/authority/settings`, `/authority/help` | Help added |

Secondary (supervisor/reviewer/admin): Districts, Infrastructure, Environmental, Data quality, Audit.

## 2. Features already working

- Role guards on authority pages  
- Report review / verify / flag via `/api/suraksha/reports`  
- SOS acknowledge / resolve / assign via `/api/suraksha/sos`  
- Patrol tasks, lights, inbox overview metrics  
- Safety Map + Module 1 hotspots/alerts  
- Analysis refresh (“Update safety information”)  

## 3. Features implemented or improved

- Role-based sidebar renamed and ordered for officers  
- Dashboard **Needs attention** list from real SOS + reports  
- Reports show ID, category, description, location, time; confirmations; friendly statuses  
- Emergency cards highlight new items; confirmations explain in-app-only meaning  
- Risk Alerts show area, concern, verified count, last seen, suggested attention  
- Deep links `?view=risk|sos` for nav and notifications  
- Help page for real workflows only  
- Notifications open related screens; hide delivery/kind jargon  

## 4. Role-wise navigation

| Role | Primary nav |
| --- | --- |
| supervisor / reviewer / admin | Dashboard, Reports, Emergency Reports, Safety Map, Risk Alerts, Notifications, Analytics, Exports, … Settings, Help |
| supervisor / admin | + Assignments (`/authority/patrol`), Audit |
| admin | + Municipal work, My tasks |
| patrol | Assignments, Safety Map, Notifications, Help |
| municipal | Assignments, Infrastructure, Safety Map, Notifications, Help |

Permissions unchanged; page `requireRoles` unchanged.

## 5. Backend still missing (not faked)

- Report photo/image attachments (no schema field)  
- Assign officer on ordinary incident reports (only SOS/task assign exists)  
- Live dispatch / SMS / radio  
- New permission model  

## 6. Files changed

- `docs/AUTHORITY_DASHBOARD_PLAN.md`  
- `docs/AUTHORITY_DASHBOARD_REPORT.md`  
- `web/src/components/suraksha/AuthorityShell.tsx`  
- `web/src/components/suraksha/Workspaces.tsx`  
- `web/src/components/suraksha/AuthorityAlertsPage.tsx`  
- `web/src/components/suraksha/ui.tsx`  
- `web/src/app/authority/alerts/page.tsx`  
- `web/src/app/authority/help/page.tsx` (new)  
- `web/src/(user)/notifications/page.tsx` → `web/src/app/(user)/notifications/page.tsx`  

## 7. Validation

| Check | Result |
| --- | --- |
| Web `tsc --noEmit` | **PASS** |
| ESLint (changed files) | **PASS** (0 errors) |
| Next.js production build | **PASS** (includes `/authority/help`) |

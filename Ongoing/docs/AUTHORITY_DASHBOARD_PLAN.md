# Authority Dashboard — Feature Plan

**Path:** `/Users/anushak/Projects/3rd Semester/Ongoing`  
**Date:** 2026-11-28  
**Approach:** Inspect first; improve in place; no permission model changes; no Module 1 threshold changes.

## Existing roles (unchanged)

| Role | Access today |
| --- | --- |
| `supervisor` | Full authority workspace + patrol assignment |
| `reviewer` | Incidents, map, alerts, intelligence, exports, quality, settings (no patrol assign) |
| `admin` | All of the above + municipal + patrol |
| `patrol` | My tasks + Safety Map |
| `municipal` | Municipal work + Infrastructure + Safety Map |

Page guards already enforce these. Nav will mirror them; no new roles or APIs.

## Target structure ↔ existing routes

| Desired section | Route (preserve) | Status |
| --- | --- | --- |
| 1. Dashboard | `/authority` | Works; needs priority / pending-work UX |
| 2. Reports | `/authority/incidents` | Works; missing description, confirmations, friendly status labels |
| 3. Emergency Reports | `/authority/alerts?view=sos` | Works via tab; needs clearer nav + urgency |
| 4. Safety Map | `/authority/map` | Works |
| 5. Risk Alerts | `/authority/alerts?view=risk` | Works; copy polish |
| 6. Assignments | `/authority/patrol` (supervisor/admin), `/patrol` (patrol) | Works; in-app only disclaimer |
| 7. Notifications | `/notifications` | Works; link from shell |
| 8. Reports & Analytics | `/authority/intelligence` (+ exports/districts) | Works; rename nav |
| 9. Settings & Help | `/authority/settings`, `/authority/help` (new) | Settings exists; Help missing |

Secondary (keep for supervisors/admins, clearer labels): Infrastructure, Environmental, Data quality, Audit, Exports, Districts.

## APIs already supporting actions

- `GET/PATCH /api/suraksha/reports` — list + review/verify/flag  
- `GET/PATCH /api/suraksha/sos` — list + acknowledge/resolve/assign  
- `GET/POST/PATCH /api/suraksha/tasks` — units + tasks  
- `GET /api/suraksha/inbox` — overview metrics + notices  
- `GET /api/suraksha/analysis/*` + refresh — hotspots, alerts, summary  
- Lights / exports / messages — as today  

## Gaps (no fake features)

| Gap | Plan |
| --- | --- |
| Report images | Not in schema — show description only; do not invent media UI |
| Live police dispatch | Not integrated — keep disclaimer |
| Help section | Add static Help page describing real workflows only |
| Overview “what needs attention” | Build priority list from existing inbox overview + reports/sos counts |
| Confirmations | Client confirm dialogs before verify/flag/ack/resolve |
| Assign officer on incidents | Not in reports API — only SOS/task assign; do not fake |

## Implementation scope (this pass)

1. Restructure `AuthorityShell` nav labels/order by role.  
2. Overview: priority panel + clearer metrics.  
3. Incidents: description, friendly statuses, confirmations.  
4. Alerts: `?view=` deep link, urgency styling, confirmations, clearer Risk Alert copy.  
5. Help page + Settings titles.  
6. Soften remaining Hotspot board jargon.  
7. Validate tsc / eslint / build + final report.  

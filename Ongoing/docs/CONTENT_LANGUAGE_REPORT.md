# SurakshaSetu — User-facing content & language refinement

**Path:** `/Users/anushak/Projects/3rd Semester/Ongoing`  
**Date:** 2026-11-28

## 1. Screens reviewed

**Citizen web:** Landing, login, home, notifications, SOS/emergency, my reports, community dashboard, public map popups, about  
**Authority web:** Shell titles, Overview, Incident Management, Safety Map, Hotspot Analysis, Risk Alerts & Emergencies, District overview, patrol/municipal, Data quality, Settings, admin hotspots  
**Citizen mobile:** Home, Map, Report, Incident form, Risk Alerts, Emergency SOS, Profile links, Notifications, About, Community, bootstrap  
**Authority mobile:** Settings, Exports  

## 2. Technical content removed or rewritten

- “Module 1 / Module 2”, analysis pipeline, grid-cell / DBSCAN / KDE jargon in authority and citizen UI  
- “backend”, “API”, “expo demo”, “demonstration / simulated dispatch” on citizen-facing surfaces  
- “OpenStreetMap / GPS optional” map footnotes softened where not legally required  
- “synthetic / live / generated” labels → Sample / Verified / Community  
- Notification and SOS system messages rewritten for natural language  
- Authority Data quality / Settings / admin hotspots copy rewritten without module names  
- Exact emergency disclaimer retained where required  

## 3. New wording patterns

- Metrics: “Reports awaiting review”, “Active emergency reports”, “Current safety hotspots”  
- Actions: “Mark as verified”, “Flag report”, “Update safety information”, “Create emergency report”  
- Empty states: “No safety hotspots…”, “No risk alerts… That does not mean every area is safe.”  
- Notices: “A new incident report has been submitted.” / “Your report status has been updated.” / “A new safety alert is available for your area.”  
- Quality: “Safety summary is not available yet. Use Update safety information on Overview…”  
- Settings: “Safety scoring rules are fixed for this deployment…”  

## 4. Key files changed

Web: `AuthorityShell.tsx`, `Workspaces.tsx`, `AuthoritySafetyMap.tsx`, `AuthorityAlertsPage.tsx`, `LandingPage.tsx`, `CitizenHome.tsx`, `RiskAlertButton.tsx`, `store.ts` (user messages), `analysis/refresh/route.ts`, `login/page.tsx`, `sos/page.tsx`, `notifications/page.tsx`, `districts/page.tsx`, `CommunityDashboard.tsx`, `StreetMapInner.tsx`, `intelligence/page.tsx`, `authority/quality/page.tsx`, `authority/settings/page.tsx`, `admin/hotspots/page.tsx`, `(user)/about/page.tsx`  

Mobile: `alerts.tsx`, `index.tsx` (tabs + bootstrap), `emergency.tsx`, `RiskAlertDock.tsx`, `report.tsx`, `incident.tsx`, `SurakshaMap.tsx`, `about.tsx`, `community.tsx`, `notifications.tsx`, `settings.tsx`, `exports.tsx`, `api.ts`  

## 5. Validation

| Check | Result |
| --- | --- |
| Web `tsc --noEmit` | **PASS** |
| Mobile `tsc --noEmit` | **PASS** |
| ESLint on rewritten files | **PASS** (0 errors; pre-existing `<img>` warnings only) |
| Next.js production build | **PASS** |

## 6. Intentionally retained technical content

- **Authority Settings scoring defaults** — plain-language thresholds for authorized officers (no Module names). Threshold values themselves were not changed.  
- **Map tile attribution** — “OpenStreetMap” copyright string required by license.  
- **Internal code comments** (`store.ts`, `refresh.ts`) — not shown to end users.  
- **Required disclaimer** — Call 112 / does not dispatch police / SMS wording kept verbatim.  
- **Authority honesty notes** — empty areas are not marked safe; in-app tasks are not live radio dispatch.  
- **About academic title** — kept as documentation credit; contributor lines no longer use Module numbers.  

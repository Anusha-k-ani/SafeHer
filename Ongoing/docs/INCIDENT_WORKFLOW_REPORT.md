# SurakshaSetu — Incident Management Simplification & Workflow Validation

**Path:** `/Users/anushak/Projects/3rd Semester/Ongoing`  
**Date:** 2026-11-28  
**Language baseline:** `docs/CONTENT_LANGUAGE_REPORT.md`

## How the simplified workflow works

1. Citizen submits an incident in the mobile app (category + description required; location optional).  
2. Server validates category, description length, occurrence time, and Karnataka coordinates when present.  
3. Report is stored with status **Submitted**, unique ID (`INC-…`), and an initial review-history entry.  
4. Citizen and reviewing authorities receive in-app notices.  
5. Authority **Reports** screen lists reports in New / Under Review / Verified / Flagged tabs.  
6. Officer opens a report detail panel, then **Start Review** → **Verify Report**, or **Flag for Further Review**.  
7. Status, review history, audit, and citizen notice update only after the server accepts a valid transition.  
8. Only **Verified** store rows are eligible for Module 1 hotspot clustering (existing pipeline rule; thresholds unchanged).

## What officers see

**List:** category, short description, location, date/time, status badge. Search + category filter. Report ID kept for the detail panel.

**Detail sections:**
- Report information (ID, category, submission time, status)  
- What happened? (original citizen description; no photos yet)  
- Where did it happen? (address/area; OSM preview when coordinates exist; Safety Map link)  
- Review information (status, flag reason, review history)  
- Available actions with short explanations + confirmation  

## Actions by role

| Role | View incidents | Start Review | Verify | Flag | Assign officer on incident |
| --- | --- | --- | --- | --- | --- |
| supervisor / reviewer / admin | Yes | Yes | Yes | Yes | **Not supported** (SOS/tasks only) |
| patrol / municipal / public | Own reports only / none | No | No | No | No |

Reject is not a separate status; officers use **Flag for Further Review** with a required reason.

## What citizens see after submission

- Success screen with the real report ID  
- **My reports** with friendly status labels and plain-language meaning  
- In-app notice when status changes (e.g. “Report INC-0001 is now Verified.”)  
- Messages thread with authorities when used  

## Backend / store changes

- Added `review_history` on incident reports (normalized for older rows).  
- Description must be at least 8 characters.  
- Citizen status notices use friendly status names.  
- No Module 1 threshold changes. No fake dispatch/notifications.

## Files changed

- `web/src/lib/suraksha/store.ts`  
- `web/src/components/suraksha/IncidentManagement.tsx` (new)  
- `web/src/components/suraksha/Workspaces.tsx` (re-exports IncidentsBoard)  
- `web/src/app/authority/incidents/page.tsx`  
- `mobile/app/(citizen)/incident.tsx`  
- `mobile/app/(citizen)/my-reports.tsx`  
- `mobile/lib/types.ts`  
- `docs/INCIDENT_WORKFLOW_REPORT.md`

## Tests executed

| Check | Result |
| --- | --- |
| Web `tsc --noEmit` | **PASS** |
| Mobile `tsc --noEmit` | **PASS** |
| ESLint (changed web files) | **PASS** |
| Next.js production build | **PASS** |
| `scripts/e2e-full-workflow.mjs` (A–G, H) | **PASS** |
| Short description rejected | **PASS** |
| Invalid coordinates rejected | **PASS** |
| Submit without coordinates | **PASS** |
| Duplicate `client_id` blocked | **PASS** |
| Review history after Start Review | **PASS** |
| Invalid `submitted → verified` blocked | **PASS** |
| Citizen cannot verify | **PASS** |
| Municipal cannot list incidents | **PASS** |
| Citizen report isolation | **PASS** |
| Attachment upload | **NOT SUPPORTED** (schema has no attachments; correctly absent) |
| Analysis eligibility after verify | **PASS** by existing Module 1 rule (only `verified` → approved); full refresh clustering **NOT RE-RUN** in this pass beyond E2E refresh start |
| Mobile UI device automation | **NOT TESTED** (API + TypeScript covered; Expo UI exercised via code review) |

## Remaining issues

- No photograph/attachment upload in the current schema.  
- No assign-officer action on ordinary incident reports.  
- No separate Reject status (Flag covers invalid/duplicate).  
- Jurisdiction filtering beyond role (district scoping) is not implemented; authorities with review roles see all operational reports.  

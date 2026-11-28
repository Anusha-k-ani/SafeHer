# SurakshaSetu UI redesign — validation & gaps

## Validation (this phase)

| Check | Result |
| --- | --- |
| Mobile `tsc --noEmit` | Pass |
| Web CSS rebuild (`build-css.mjs`) | Pass |
| Web `tsc --noEmit` | Pass (no errors reported before lint) |
| ESLint on authority redesign files | Pass after Alert/Map lint fixes |
| Next.js production build | Pass (`/authority/map`, `/authority/alerts`, `/authority/intelligence` listed) |

## Scope preserved

- Authority role gates unchanged (`requireRoles` on authority routes).
- Citizen Bearer auth / mobile API clients unchanged.
- No backend route contract or database schema changes in this phase.
- Manrope + Leaflet + Recharts retained.
- No fabricated notifications, charts, hotspots, or geographies — empty/unavailable states when APIs return nothing.

## Functionality gaps (backend / product phase)

1. **True emergency dispatch** — In-app SOS does not notify live police radio/SMS/112; only records demo workflow status.
2. **Police / hospital POI layers** — Safety Map states these as unavailable; no dataset/API yet.
3. **Live patrol GPS** — Patrol unit location remains unavailable by design in demo store.
4. **Push / SMS notifications** — Risk Alerts are analysis JSON only; no push pipeline.
5. **Municipal work-order export** — Streetlight status transitions are in-app only.
6. **Module 1 refresh orchestration** — Hotspots/Risk Alerts depend on analysis files + refresh job; empty until refresh succeeds.
7. **Citizen Risk Alert subscriptions** — Alerts tab reads `/api/suraksha/analysis/alerts`; no per-user geo subscription API.

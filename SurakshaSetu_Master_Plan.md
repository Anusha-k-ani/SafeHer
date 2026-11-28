# SurakshaSetu — Master Product & Engineering Plan

**Safe Spaces. Stronger Communities.**  
**Academic title:** Incident Analysis and Hotspot Identification for Security Provision Against Women Harassment in Public Spaces  
**Institution:** BMS Institute of Technology & Management, Department of MCA  
**Guide:** Dr. M. Sridevi  
**Version:** 1.0 | Proposed development specification | 29 November 2026

## 1. Vision and scope

Build a public-space safety ecosystem for Karnataka that enables accessible reporting, accountable incident review, coordinated patrol work and evidence-based infrastructure improvements, with a focus on women's safety. The product consists of one mobile app with exactly two roles (Citizen and Patrol Officer), a police authority web administration system, and shared backend and geospatial analysis services.

### Existing baseline (from supplied README)

The repository describes citizen reporting, streetlight reports, in-app emergency records, report history, in-app notifications, officer verification, Risk Alerts, hotspot insights, district views and demonstration patrol/municipal tasks. It uses Next.js 16, React 19, TypeScript, Expo 54, Leaflet, Recharts, a Python analysis pipeline, Karnataka datasets and a local JSON operational store. Optional Supabase configuration exists. These are README claims, not independently tested implementation status. Preserve working features and inspect the code before replacing them.

### Non-negotiable safety boundaries

- Call 112 for immediate danger; expose a prominent native dialer action. The demo does not dispatch police, automatically call 112, send SMS or deliver push notifications.
- In-app SOS is not an FIR, a police dispatch confirmation or a guarantee of rescue. Risk Alerts are area-level information, not individual SOS requests.
- No reports means insufficient information, not safety. Never promise a safe route or predict individual criminality.
- Live operational use requires police authorization, staffing, security review, legal/privacy review and tested escalation procedures. Keep simulated records visibly separated from operational data.

## 2. Product architecture and roles

```mermaid
flowchart TD
 C[Citizen mobile] --> API[Authenticated API]
 P[Patrol mobile] --> API
 A[Police admin web] --> API
 API --> DB[(PostgreSQL and PostGIS)]
 API --> Q[Job queue and notification service]
 API --> E[Private evidence storage]
 DB --> ML[Python geospatial analysis]
 ML --> DB
 Q --> C
 Q --> P
 Q --> A
```

| Role | Scope | Permissions |
|---|---|---|
| Citizen | Own records and public aggregates | Submit, track, manage contacts and consent |
| Patrol officer | Assigned tasks and authorized jurisdiction | Accept tasks, update status, submit field observations |
| Control room operator | Assigned jurisdiction | Triage SOS, assign and escalate tasks |
| Reviewer | Assigned jurisdiction | Review reports, request information, verify or flag |
| Station supervisor | Station jurisdiction | Approve assignments, closures, overrides and escalations |
| District administrator | District | Manage stations, resources, alerts and district analytics |
| State administrator | State | Aggregate oversight and delegated administration |
| Municipal coordinator | Referred infrastructure cases | Update repair tasks only; no sensitive incident access |
| Auditor | Approved scope | Read audit records; no operational edits |

Only Citizen and Patrol Officer appear as mobile roles. Other roles are web portal permission profiles. Officer registration is invitation-only, verified by authorized administrators; never allow self-selected officer privileges. Enforce permissions on the server, including jurisdiction and object ownership.

## 3. Citizen mobile application

Suggested navigation: Home, Safety Map, Report, My Activity, Profile. Persistent emergency entry point, accessible without sign-in for the 112 dialer.

| ID | Module | Functional requirements | Priority |
|---|---|---|---|
| C01 | Onboarding | Language selection (Kannada, English, Hindi proposed), consent, accessible tutorials, emergency disclaimer | P0 |
| C02 | Authentication | Phone/email sign-in, account recovery, secure sessions; optional guest draft | P0 |
| C03 | Home | Quick report, SOS, nearby published alerts, report updates, safety resources | P0 |
| C04 | Incident report | Category, description, incident time, optional map pin/GPS, urgency, optional contact preference, review and receipt | P0 |
| C05 | Anonymous reporting | Submit without public identity; rate limits, clear explanation of anonymity limits, secure reference token for follow-up | P1 |
| C06 | Evidence | Optional photos, video, audio or documents; preview, remove, upload progress, restricted access and metadata minimization | P1 |
| C07 | Emergency SOS | Accessible confirmation, 112 dialer, optional location with accuracy and timestamp, in-app receipt and explicit acknowledgement state | P0 |
| C08 | Trusted contacts | Add, verify and revoke contacts; consent-based sharing; no contact-book upload by default | P1 |
| C09 | Safe Journey | Destination, expected arrival, check-in timer, manual end, opt-in temporary sharing, missed check-in reminder; no automatic police dispatch | P1 |
| C10 | Safety map | Generalized verified incident clusters, infrastructure status, public alerts, filters by time/category, data freshness and coverage labels | P0 |
| C11 | Route awareness | Compare routes using available infrastructure and aggregated incident context; disclose uncertainty and never label routes guaranteed safe | P2 |
| C12 | My reports | Timeline, status, reference number, request-for-information replies, correction requests, feedback | P0 |
| C13 | Infrastructure | Report broken streetlights, damaged sidewalks, unsafe crossings and visibility concerns; track referral and repair | P0 |
| C14 | Notifications | In-app inbox, optional push after implementation; generic lock-screen text, preferences and deduplication | P0/P1 |
| C15 | Offline mode | Encrypted local drafts, queued non-emergency reports, retry and sync state; SOS must clearly indicate no delivery when offline | P1 |
| C16 | Safety resources | 112, verified local resources, reporting guidance and support information with review dates | P0 |
| C17 | Accessibility | Screen-reader labels, large touch targets, scalable text, high contrast, voice dictation with consent and text alternatives | P0/P1 |
| C18 | Privacy center | Manage permissions, active sharing, data access/deletion requests, notification privacy and sign-out | P0 |
| C19 | Community feedback | Optional post-resolution survey and infrastructure improvement feedback; no public accusations or suspect profiles | P1 |

### Incident categories

Verbal harassment, stalking/following, unwanted physical contact, threats, unsafe public transport experiences, poor lighting, unsafe infrastructure and other concerns. Categories are reporting aids, not legal determinations. Avoid requiring survivors to provide evidence or exact location to submit a report.

### Citizen screen inventory

Splash; onboarding; language; login/recovery; home; category selection; report form; location picker; attachment preview; review/receipt; SOS confirmation/status; map/filter/alert detail; report history/detail; private follow-up; contacts; journey setup/active/check-in/end; notifications; resources; feedback; settings/privacy; offline/error states.

## 4. Patrol officer mobile application

Suggested navigation: Dashboard, Assignments, Map, Activity, Profile. No public access to patrol locations or schedules.

| ID | Module | Functional requirements | Priority |
|---|---|---|---|
| P01 | Officer authentication | Invitation, verified officer profile, MFA, station/jurisdiction, revocable device session | P0 |
| P02 | Duty management | Start/end shift, availability, break and unavailable states; supervisor visibility | P0 |
| P03 | Dashboard | Assigned urgent tasks, pending cases, shift summary, operational notices | P0 |
| P04 | Assignment inbox | Accept or decline with reason, acknowledge, view authorized incident details, escalation | P0 |
| P05 | Task execution | En route, arrived, action taken, resolution requested; timestamps and notes | P0 |
| P06 | SOS tasks | Receive authorized assignments, acknowledge, report inability to respond and request reassignment | P0 |
| P07 | Officer map | Assigned cases, authorized hotspot summaries, infrastructure issues, navigation to assigned locations | P0 |
| P08 | Field observations | Submit observations, notes and authorized attachments; distinguish observations from verified findings | P1 |
| P09 | Duty location | Optional policy-approved on-duty sharing, visible indicator, automatic stop at shift end, limited retention | P1 |
| P10 | Patrol planning | Supervisor-approved area tasks based on aggregated demand, staffing and infrastructure context | P1 |
| P11 | Infrastructure follow-up | Confirm repair status, add observations, refer to municipal team | P1 |
| P12 | Secure communication | Case-linked messages and assistance requests, restricted membership, audit history | P1 |
| P13 | Offline field work | Encrypted drafts and sync; conflict handling; no false delivery acknowledgements | P1 |
| P14 | Shift handover | Pending task summary, supervisor-approved transfer, handover acknowledgement | P1 |
| P15 | Activity and profile | Own completed assignments, shift history, settings and support | P0 |

### Patrol screen inventory

Officer login/MFA; duty setup; dashboard; task list/detail; acknowledgement; map; status update; field notes/evidence; assistance request; case messages; shift handover; activity; profile; offline and permission states.

## 5. Police authority web administration system

Build a desktop-first responsive command workspace with a persistent jurisdiction selector, global authorized search, notification center, role-aware sidebar and audit context. Sensitive details must be hidden unless needed for the operator's work.

| ID | Module | Functional requirements | Priority |
|---|---|---|---|
| A01 | Command dashboard | Incoming reports, unacknowledged SOS, pending reviews, available officers, aging tasks, infrastructure backlog; filters and freshness | P0 |
| A02 | Emergency control room | Live in-app queue, human triage, acknowledgement, assignment, reassignment, escalation, closure review; demo badge until authorized | P0 |
| A03 | Incident management | Search/filter, review evidence, request information, verify/flag, duplicate linking, assignment, case timeline and closure reason | P0 |
| A04 | Patrol management | Officer roster, duty status, workload, assignment board, shift handovers, supervisor overrides | P0 |
| A05 | GIS workspace | Authorized incident layers, generalized public layers, district/station boundaries, time filters, infrastructure, data quality | P0 |
| A06 | Hotspot intelligence | Cluster summaries, temporal trends, category breakdown, sample size, confidence limitations, comparison windows | P0 |
| A07 | Risk Alert management | Draft from eligible aggregate data, human approval, jurisdiction, expiry, public wording, correction/retraction history | P0 |
| A08 | Municipal coordination | Refer infrastructure cases, responsible agency, due date, repair evidence, citizen feedback, reopen workflow | P1 |
| A09 | Organization management | State/district/station hierarchy, boundary mapping, officer invitation, role assignment, access revocation | P0 |
| A10 | Evidence workspace | Restricted viewing, malware scan status, integrity hashes, chain-of-access log, approved exports | P1 |
| A11 | Reports and analytics | Incident trends, acknowledgement times, resolution times, backlog, recurrence, data coverage; CSV/PDF exports with scope controls | P1 |
| A12 | Citizen communication | Case-linked requests and replies, approved public advisories, templates and delivery status | P1 |
| A13 | Audit and compliance | Searchable access/change logs, export audit, privileged action review, retention and deletion workflows | P0 |
| A14 | Configuration | Categories, severity guidance, escalation timers, languages, notification templates and feature flags | P1 |
| A15 | Data quality | Missing location/time, duplicates, demo records, dataset provenance, analysis run health | P0 |
| A16 | System monitoring | API health, job failures, delivery errors, backups, incident response and service status | P1 |
| A17 | Feedback and impact | Survey trends, infrastructure outcomes, recurring issue review and improvement actions | P2 |

### Admin screens

Login/MFA; overview; SOS queue/detail; incident queue/detail; assignment board; officers and shifts; GIS explorer; hotspot detail; alert editor/approval; infrastructure queue/detail; districts/stations; users/roles; evidence; analytics/export; audit logs; data quality; settings; system health.

## 6. End-to-end workflows

### 6.1 Ordinary incident

```mermaid
flowchart TD
 A[Citizen submits] --> B[Received]
 B --> C[Reviewer triage]
 C --> D{Review outcome}
 D --> E[Needs information]
 E --> C
 D --> F[Verified]
 D --> G[Flagged or duplicate]
 F --> H[Eligible aggregate analysis]
 F --> I[Assign if action needed]
 I --> J[Field action]
 J --> K[Supervisor closure review]
 K --> L[Closed and citizen notified]
```

Keep verification state separate from operational case state. Verification: pending, in review, needs information, verified, flagged, duplicate. Operational: received, assigned, in progress, resolved pending review, closed, reopened. Verification is not proof of guilt. Every transition records actor, timestamp and reason; citizens see appropriate non-sensitive updates.

### 6.2 SOS

Citizen opens emergency screen → prominently offers 112 dialer → optionally submits in-app SOS with consented location → server receipt → authorized operator acknowledgement → assignment if staffed and authorized → officer acknowledgement → status updates → supervisor closure. If no connection, show not sent; if no operator acknowledgement, show pending and encourage calling 112. Never infer that help is on the way from a server receipt. Configure acknowledgement/escalation targets only after police agreement; demo timers are simulations.

### 6.3 Safe Journey

Citizen chooses expected arrival and trusted contact → explicitly enables temporary sharing → active session with visible stop control → check-in reminder → user confirms arrival or misses check-in → contact notification only if configured, consented and delivery capability exists → session expires and sharing stops. No hidden tracking or automatic police response. Allow manual emergency access throughout.

### 6.4 Infrastructure

Citizen submits fault → reviewer validates/refers → municipal coordinator accepts → repair scheduled → repair evidence submitted → closure review → citizen feedback/reopen. Track referral age and recurring faults without publishing reporter identity.

### 6.5 Hotspot to intervention

Eligible verified reports → scheduled analysis → quality checks → aggregate hotspot draft → supervisor reviews limitations → approves public Risk Alert or internal improvement task → intervention recorded → compare later reporting and infrastructure outcomes. Changes in report counts alone do not prove crime reduction.

## 7. Safety intelligence and GIS

- Preserve the Python pipeline in `Ongoing/Module1_Analysis/` and inspect its actual algorithms before modification. Proposed methods: spatial grid aggregation as interpretable baseline; DBSCAN or KDE as optional evaluated alternatives.
- Use Karnataka district and OSM context with documented provenance, timestamps, licensing and attribution. Validate coordinates, deduplicate, exclude demo/flagged/pending records, and handle missing locations explicitly.
- Store analysis version, input snapshot, parameters, run time, counts and output validity. Publish only approved aggregate layers; suppress sparse cells and generalize sensitive locations. Exact incident coordinates are restricted to authorized case work.
- Compare time windows and category distributions. Label coverage, reporting bias, small samples and uncertainty. Avoid treating raw counts as population-adjusted rates without reliable denominators.
- Human-approved patrol recommendations may consider workload, verified aggregate patterns and infrastructure needs; never use protected traits, individual risk scores, facial recognition or predictive suspect profiling.
- Optional AI: multilingual translation, report categorization suggestions, redaction assistance and summarization for reviewers. Human confirmation required; no automated credibility or guilt decisions. Treat submitted text as untrusted, restrict model access and do not send sensitive evidence to external models without approval.
- Evaluate spatial stability, false alert burden, privacy leakage, data completeness and usefulness to reviewers. Maintain reproducible synthetic test datasets.

## 8. Technical architecture

| Layer | Proposed approach |
|---|---|
| Mobile | Retain Expo 54, React Native, Expo Router and TypeScript; role-specific route groups, shared components, secure token storage |
| Web | Retain Next.js 16, React 19, Tailwind, Leaflet and Recharts; modular admin workspace |
| API | Extend existing Next.js API routes with service/repository layers, schema validation and versioned contracts; split services only when justified |
| Database | PostgreSQL + PostGIS; managed Supabase or self-hosted PostgreSQL as deployment choice, not assumed existing |
| Auth | Production identity provider or hardened server auth; MFA for officers/admins, short-lived sessions and revocation |
| Evidence | Private object storage, short-lived signed URLs, quarantine/scanning, checksums |
| Async work | Durable jobs for notifications, analysis and exports; retries and dead-letter handling |
| Realtime | Authorized WebSocket/SSE or managed realtime; polling fallback; reconnect and missed-event recovery |
| Notifications | In-app inbox first; Expo push/APNs/FCM after testing; SMS/contact delivery only with consent and configured provider |
| Analysis | Python batch worker, versioned geospatial outputs and scheduled refresh |
| Observability | Structured redacted logs, metrics, traces, alerts and health checks |

### Proposed repository organization

```text
Ongoing/
  mobile/                 # Expo app: citizen and patrol route groups
  web/                    # Next.js: police admin, existing citizen web, API
  Module1_Analysis/       # Python analysis and tests
  Dataset/                # Licensed context inputs; no sensitive raw data in Git
  packages/contracts/     # Shared schemas and API types (proposed)
  database/migrations/    # Schema and access policies (proposed)
  docs/                   # Requirements, design, tasks, API and runbooks
  tests/                  # Cross-platform integration and E2E (proposed)
```

Retain the existing citizen web interface unless explicitly retired. Do not introduce a second mobile app or third mobile role. Confirm monorepo tooling and dependencies before moving files.

## 9. Data model

| Entity | Important fields / relationships |
|---|---|
| users, role_assignments | Identity, status, role, jurisdiction, permission scope |
| jurisdictions, stations | Parent hierarchy, boundaries, station metadata |
| officer_profiles, shifts | Verified identity reference, station, duty state, start/end |
| incidents | Reporter nullable, category, narrative, occurred_at, restricted geometry, verification and case states |
| incident_events | Incident, actor, transition, reason, timestamp |
| evidence | Case reference, private object key, checksum, scan state, access classification |
| sos_events | Reporter, optional location, accuracy, receipt/acknowledgement timestamps, state |
| assignments | Case or SOS reference, officer, priority, status, supervisor, timestamps |
| infrastructure_reports | Fault type, location, referral, repair state, agency |
| trusted_contacts, journey_sessions | Consent, verified contact, expiry, check-in state |
| location_shares | Purpose, authorized viewers, expiry, revocation; minimize precision and retention |
| notifications | Recipient, template, channel, delivery state, dedupe key |
| case_messages | Case, sender, restricted participants, body, timestamp |
| analysis_runs, hotspots | Input version, algorithm, window, aggregate geometry, count, quality metadata |
| risk_alerts | Hotspot reference, public text, approval, validity, publication state |
| feedback, audit_events | Outcome feedback; append-only actor/action/resource/time and reason |

Use UUIDs, UTC timestamps, spatial indexes, foreign keys, transactions, idempotency keys and optimistic concurrency. Separate sensitive identity/location from public aggregates. Migration: backup JSON, map legacy IDs, validate counts and references, import into staging, compare results, then cut over with rollback plan. Never migrate demo accounts as real officer identities.

## 10. Proposed API contracts

All routes below are proposed, not verified existing endpoints. Prefix `/api/v1`; validate request/response schemas, enforce object and jurisdiction access, paginate lists and return structured errors.

| Method and route | Purpose |
|---|---|
| POST /auth/session | Authenticate via chosen provider |
| GET /me | Role and authorized scope |
| POST /incidents | Submit incident with idempotency key |
| GET /me/incidents | Own reports |
| GET /incidents/:id | Authorized case detail |
| POST /incidents/:id/review | Review decision and reason |
| POST /incidents/:id/messages | Restricted follow-up |
| POST /evidence/upload-intents | Authorized signed upload |
| POST /evidence/:id/complete | Verify upload and enqueue scan |
| POST /sos | Create in-app emergency record |
| GET /sos/:id | Authorized status |
| POST /sos/:id/acknowledge | Operator acknowledgement |
| POST /assignments | Authorized assignment |
| PATCH /assignments/:id/status | Validated task transition |
| POST /shifts/start, /shifts/end | Duty management |
| POST /infrastructure | Submit infrastructure issue |
| POST /infrastructure/:id/referrals | Municipal referral |
| GET /public/map | Generalized public map data |
| GET /admin/hotspots | Scoped analysis results |
| POST /admin/risk-alerts | Draft alert |
| POST /admin/risk-alerts/:id/publish | Authorized approval/publication |
| POST /journeys | Create consented journey |
| POST /journeys/:id/check-in | Check in or end |
| GET /notifications | Own inbox |
| GET /admin/audit | Authorized audit search |
| POST /admin/exports | Scoped asynchronous export |

Use event types `incident.created`, `incident.reviewed`, `sos.received`, `sos.acknowledged`, `assignment.updated`, `alert.published`, `journey.expired`. Events contain minimal identifiers; clients fetch authorized details. Prevent duplicate assignments and conflicting transitions transactionally.

## 11. Security, privacy and responsible deployment

- Server-side RBAC plus jurisdiction/object-level checks; deny by default. Test cross-district access and ID enumeration. MFA for privileged roles, secure cookies/tokens, rate limits and account revocation.
- Encrypt transport and storage; private attachments; strip unnecessary metadata from public derivatives while preserving authorized originals where required. Scan uploads and restrict size/type. No sensitive data in analytics, crash logs or push previews.
- Explicit purpose-specific consent for location and contact sharing; revocation, visible indicators and automatic expiry. No off-duty tracking. No public exact incident pins, victim identities, patrol positions or schedules.
- Define retention by data class with police/legal approval; support access/correction/deletion requests subject to lawful retention. Review applicable Indian privacy, evidence and police requirements before deployment; this plan is not legal certification.
- Separate demo/staging/production; synthetic data only for public demonstrations. Rotate demo credentials, remove default passwords from production and keep secrets out of Git.
- Audit sensitive reads, edits, exports and role changes; tamper-resistant storage, restricted access and periodic review. Backup and restore drills, breach response and service outage playbook.
- Prevent harassment through reporting abuse controls, human moderation and restricted communication. Do not expose accusations publicly or penalize reporters solely on automated flags.

## 12. Quality and acceptance criteria

| Area | Acceptance criteria |
|---|---|
| Role separation | Citizen cannot access officer/admin APIs; patrol sees only assigned/authorized cases; cross-jurisdiction tests pass |
| Reporting | Valid submission returns reference; retry does not duplicate; optional location/evidence can be omitted |
| SOS | Receipt and human acknowledgement are distinct; offline failure visible; 112 action available; no misleading dispatch claim |
| Assignments | Invalid transitions rejected; concurrent assignment handled; all changes audited |
| Map | Only eligible aggregate records shown publicly; sparse locations suppressed; unknown coverage labelled |
| Evidence | Unauthorized downloads denied; unscanned uploads quarantined; signed URLs expire |
| Journey | Sharing stops on expiry/revocation; missed check-in does not imply police dispatch |
| Accessibility | Screen-reader and large-text flows tested; emergency action usable without color alone |
| Reliability | Network loss, retries, reconnect, notification failure and backup restore tested |
| Analysis | Reproducible runs; demo and unverified data excluded; quality metadata displayed |

Testing: unit tests for state machines and permissions; API integration tests against test DB; mobile E2E on Android/iOS; web E2E with Playwright; Python pipeline regression tests; accessibility checks; load tests using synthetic records; security review and threat modeling. Proposed initial engineering targets: p95 ordinary API response under 500 ms at agreed test load (excluding uploads/analysis), 99.5% pilot availability target, no unresolved critical security defects. These are targets, not measured performance or emergency-service SLAs.

## 13. Delivery roadmap and backlog

Indicative 12-week plan for a small team; adjust after repository audit and staffing assessment. P0 = MVP, P1 = pilot enhancement, P2 = advanced impact. External approvals can extend the schedule.

| Phase | Weeks | Deliverables | Exit gate |
|---|---|---|---|
| 0 Discovery | 1 | Code audit, existing feature matrix, stakeholder interviews, threat model, UX flows | Scope and boundaries approved |
| 1 Foundation | 2–3 | DB migrations, auth, roles, jurisdiction, API contracts, CI | Permission and migration tests pass |
| 2 Citizen MVP | 4–5 | Home, reports, SOS demo, map, history, inbox, resources | Citizen E2E passes |
| 3 Patrol and admin | 6–7 | Duty, assignments, control room, review queues, officer management, audit | End-to-end assignment demo passes |
| 4 GIS and impact | 8–9 | Analysis integration, alert approval, infrastructure referral, quality dashboards | Verified-only analysis and privacy tests pass |
| 5 Enhancements | 10–11 | Evidence, offline drafts, trusted contacts/journey, optional push, localization | Consent and failure scenarios pass |
| 6 Release | 12 | Security, accessibility, performance, documentation, demo and pilot readiness review | No critical defects; demo clearly labelled |
| Future | After pilot | Route awareness, advanced analytics, approved agency integrations | Separate authorization and evaluation |

### Implementation checklist

- [ ] Audit existing mobile routes, web pages, API endpoints, JSON schema and Python pipeline.
- [ ] Create requirements.md, design.md and tasks.md from this master plan; link feature IDs to tests.
- [ ] Approve UX wireframes and shared design tokens.
- [ ] Implement migrations, auth, jurisdiction checks and audit middleware before privileged features.
- [ ] Deliver vertical slice: citizen report → reviewer verification → patrol assignment → closure → citizen update.
- [ ] Deliver SOS simulation with explicit delivery and acknowledgement states.
- [ ] Integrate privacy-preserving map outputs and municipal referrals.
- [ ] Add consent-based journey/contact features and evidence handling.
- [ ] Run security, accessibility, offline and recovery tests.
- [ ] Publish demo runbook, architecture diagrams, API docs and deployment instructions.

## 14. Impact measurement

| Metric | Measurement |
|---|---|
| Reporting accessibility | Completion rate, abandoned forms, language usage, accessibility feedback |
| Acknowledgement | Median/p90 time from receipt to human acknowledgement; unacknowledged count |
| Resolution | Median/p90 time by category, reopened cases, aging backlog |
| Infrastructure | Repair completion rate, time to repair, recurrence |
| Data quality | Eligible verified share, missing fields, duplicate rate, coverage gaps |
| Citizen experience | Optional satisfaction and perceived usefulness; avoid coercive surveys |
| Patrol operations | Assignment completion and workload balance, interpreted with case complexity |
| Privacy and reliability | Unauthorized access incidents, failed deliveries, outages, consent revocations honored |

Establish baseline during pilot, compare comparable periods and disclose sample sizes and reporting bias. Increased reporting may indicate improved trust rather than increased crime. Do not claim reductions in harassment without appropriate evaluation.

## 15. Academic demonstration and deliverables

Use synthetic citizen reports, a simulated SOS, reviewer verification, patrol task acceptance, municipal repair and a refreshed hotspot map. Demonstrate role isolation, offline failure, alert approval and audit trail. Include architecture, ER diagram, API documentation, test evidence, screenshots of actual implementation, analysis methodology and limitations in final academic submission.

## 16. Decisions, assumptions and open questions

- Source: user-supplied SurakshaSetu README (repository `Anusha-k-ani/SafeHer`). No live repository inspection or external verification performed.
- Two mobile roles are fixed by request. Web permission profiles, PostgreSQL/PostGIS, proposed languages, API routes and roadmap are recommendations requiring team approval.
- Existing citizen web is retained provisionally; confirm whether to maintain it long term.
- Confirm police partner, jurisdiction boundaries, staffing, emergency escalation protocol, data retention, approved hosting, identity provider, map provider and budget before real deployment.
- Existing local JSON/demo authentication is suitable only for demonstration; migration and security hardening are required for a real pilot.
- Push, SMS, live location, external police integrations and AI are proposed capabilities, not current functionality. Do not advertise them until implemented and validated.
- Repository README states no project-level license; clarify rights before distribution.

**Definition of success:** a demonstrable, accessible and privacy-preserving reporting-to-resolution workflow, with accountable human review and actionable aggregate safety insights—not a promise of guaranteed safety or emergency response.

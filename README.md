# SurakshaSetu

**Safe Spaces. Stronger Communities.**

A citizen-and-authority platform designed to support public-space safety through incident reporting, in-app Risk Alerts, interactive safety maps, and incident hotspot insights across Karnataka.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Expo](https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white)](https://expo.dev/)
[![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Leaflet](https://img.shields.io/badge/Maps-Leaflet-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)

> **Academic project:** Incident Analysis and Hotspot Identification for Security Provision Against Women Harassment in Public Spaces  
> **Institution:** BMS Institute of Technology & Management · Department of MCA  
> **Guide:** Dr. M. Sridevi

---

## Introduction

SurakshaSetu helps communities and authorised officers share a clearer picture of public-space safety concerns. Citizens can report incidents and infrastructure issues from a web or mobile application. Authorised officers can review those reports, monitor in-app emergency submissions, and study verified patterns on maps and hotspot views.

The platform is an academic decision-support demonstration. It records in-app information for review and analysis. It does not replace emergency services.

**If someone is in immediate danger, call 112.**

---

## The problem

Public-space safety concerns are often under-reported, difficult to organise, and hard to interpret without a shared workspace. Citizens may not know how to record what happened. Officers may receive incomplete information. Maps and statistics can be misunderstood when unverified data, empty areas, or demonstration records are treated as confirmed crime forecasts.

---

## Our solution

SurakshaSetu connects citizens and authorised officers on one platform:

- Citizens submit incident and streetlight reports, create in-app emergency records, and follow their own report history.
- Officers review and verify eligible reports, manage in-app emergency submissions, and inspect safety maps, Risk Alerts, and hotspot insights.
- Safety analysis uses verified operational reports together with prepared Karnataka geospatial context.

In-app **Risk Alerts** and emergency reports are recorded inside SurakshaSetu. They do **not** dispatch police, send SMS, or call 112.

---

## Key features

### Citizen

| Feature | Description |
| --- | --- |
| Citizen login | Local demonstration accounts for signed-in reporting |
| Incident reporting | Category, description, timing, and optional location |
| Streetlight reporting | Infrastructure fault reports for municipal follow-up |
| In-app Risk Alert / emergency report | Two-step confirmation that creates an in-app emergency record |
| Interactive safety map | Reported incidents, verified activity, hotspots, and streetlights where data exists |
| Personal report history | Status updates for the signed-in citizen’s own reports |
| In-app notifications | Inbox notices about report status and alerts (not SMS or push) |
| Safety resources | Guidance that distinguishes reporting from emergency response |

### Authority

| Feature | Description |
| --- | --- |
| Operational dashboard | Daily overview of reports and emergencies needing attention |
| Incident management | Review, verify, or flag citizen incident reports |
| Emergency report management | Acknowledge, assign (in-app), and resolve SOS records |
| Safety map | Authority map layers for reports, hotspots, and infrastructure |
| Risk Alerts | Area alerts based on concentrated verified reports |
| Hotspot insights | Analysis of verified incident concentrations |
| District-level information | District-oriented activity views where analysis is available |
| Patrol and municipal workflows | Demonstration task and streetlight workflows (not live radio dispatch) |
| Reports, exports, and monitoring | Activity exports, quality notes, and audit visibility for authorised roles |

---

## How it works

```mermaid
flowchart LR
  A[Citizen submits a report] --> B[Report is recorded in the local store]
  B --> C[Authorised officer reviews the report]
  C --> D{Verified?}
  D -->|Yes| E[Eligible for safety analysis]
  D -->|Flagged / pending| F[Excluded from official clustering]
  E --> G[Hotspots and Risk Alerts update]
  G --> H[Shown on citizen and authority maps]
```

1. A citizen submits a concern with the information they can provide.
2. The report is stored and reviewing officers receive an in-app notice.
3. An authorised officer starts review, then verifies or flags the report.
4. Only eligible verified reports contribute to official hotspot analysis.
5. Risk Alerts and map layers present the resulting safety information.

**Important distinction:** Risk Alerts highlight areas with concentrated verified reports. They are not police dispatch tickets and are separate from individual emergency SOS submissions.

---

## Application preview

Project brand artwork and demo media included in this repository:

<p align="center">
  <img src="Ongoing/web/public/brand/characters/empowered-citizen.jpg" alt="SurakshaSetu citizen brand artwork" width="280" />
  <img src="Ongoing/web/public/brand/scenes/safe-street.jpg" alt="SurakshaSetu safe street brand artwork" width="280" />
</p>

<p align="center">
  <img src="Ongoing/web/public/brand/actions/report.jpg" alt="Report action artwork" width="180" />
  <img src="Ongoing/web/public/brand/actions/map.jpg" alt="Map action artwork" width="180" />
  <img src="Ongoing/web/public/brand/actions/alert.jpg" alt="Alert action artwork" width="180" />
</p>

<p align="center">
  <img src="Ongoing/web/public/data/analysis/charts/risk_levels.svg" alt="Sample risk-level chart from analysis output" width="420" />
</p>

| Preview | Path |
| --- | --- |
| Citizen demo recording | [`Ongoing/web/public/demo/citizen-demo.mp4`](Ongoing/web/public/demo/citizen-demo.mp4) |
| Authority demo recording | [`Ongoing/web/public/demo/authority-demo.mp4`](Ongoing/web/public/demo/authority-demo.mp4) |
| Architecture visual | [`.archify/architecture-safeher-20261103-000000/review-3/safeher-architecture.visual-check.1440x900.light.png`](.archify/architecture-safeher-20261103-000000/review-3/safeher-architecture.visual-check.1440x900.light.png) |

> Additional live UI screenshots can be added later. The images above are genuine repository assets, not fabricated product captures.

---

## Technology stack

| Layer | Technologies |
| --- | --- |
| Web application | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Maps and charts | Leaflet, react-leaflet, Recharts |
| Mobile application | React Native, Expo Router 54 |
| Safety analysis | Python 3 pipeline under `Ongoing/Module1_Analysis/` |
| Local operational store | JSON store used by the Suraksha web API |
| Geospatial context | Prepared Karnataka OSM / district datasets under `Ongoing/Dataset/` |

Optional Supabase configuration exists for cloud signup experiments. The primary local demonstration path uses the Suraksha web API and local demo authentication.

---

## Project architecture

```mermaid
flowchart TB
  subgraph clients [User applications]
    CW[Citizen web]
    CM[Citizen mobile - Expo]
    AW[Authority web workspace]
  end

  subgraph platform [Suraksha web platform]
    API[Suraksha API routes]
    STORE[Local operational store]
  end

  subgraph analysis [Safety analysis]
    M1[Python analysis pipeline]
    OUT[Hotspots, Risk Alerts, map layers]
  end

  CW --> API
  CM --> API
  AW --> API
  API --> STORE
  STORE --> M1
  M1 --> OUT
  OUT --> CW
  OUT --> AW
  OUT --> CM
```

Runnable code lives under **`Ongoing/`**.

```text
3rd Semester/                 ← repository root
├── README.md
└── Ongoing/
    ├── web/                  ← Next.js citizen + authority application
    ├── mobile/               ← Expo citizen / authority mobile client
    ├── Module1_Analysis/     ← Python hotspot and Risk Alert analysis
    ├── Dataset/              ← Karnataka geospatial and context inputs
    ├── docs/                 ← detailed project documentation
    ├── Module2_App/          ← earlier Module 2 mobile stub
    └── Module2_Dashboard/    ← earlier Module 2 dashboard stub
```

---

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm
- Python 3 (for the analysis pipeline)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Anusha-k-ani/SafeHer.git
cd SafeHer
```

### 2. Install and start the web application

```bash
cd Ongoing/web
npm install
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

To allow a phone on the same network to reach the API:

```bash
npm run dev:lan
```

### 3. Optional environment configuration

Local demo auth works without cloud credentials.

If you use Expo on a device or emulator, create `Ongoing/mobile/.env` from the example file and point it at your web API:

```bash
cd Ongoing/mobile
cp .env.example .env
# Set EXPO_PUBLIC_API_BASE_URL to http://127.0.0.1:3000
# or to your machine LAN address when using a physical device
```

### 4. Optional: start the mobile application

```bash
cd Ongoing/mobile
npm install
npx expo start
```

Keep the web application running so mobile requests can reach the Suraksha API.

### 5. Optional: refresh safety analysis

From `Ongoing/`:

```bash
python3 Module1_Analysis/pipeline.py
```

The pipeline reads operational reports and Karnataka inputs, then writes analysis outputs used by the maps and Risk Alerts.

---

## Demo accounts

These accounts are for **local demonstration only**. They are not production credentials and must not be treated as real authority identities.

| Role | Username | Password | Typical home |
| --- | --- | --- | --- |
| Citizen | `citizen` | `suraksha-demo` | Citizen home |
| Reviewer | `reviewer` | `suraksha-demo` | Authority workspace |
| Supervisor | `supervisor` | `suraksha-demo` | Authority workspace |
| Patrol | `patrol` | `suraksha-demo` | Patrol tasks |
| Municipal | `municipal` | `suraksha-demo` | Municipal / streetlight work |
| Admin | `admin` | `suraksha-demo` | Full authority workspace |

Suggested walkthrough:

1. Sign in as `citizen`, submit an incident, and open **My Reports**.
2. Create an in-app Risk Alert / emergency report if desired. It does not call 112.
3. Sign out and sign in as `reviewer` or `supervisor`.
4. Open **Reports**, review the submission, then verify or flag it.
5. Inspect the Safety Map, Risk Alerts, and hotspot insights.

---

## Data and responsible use

- SurakshaSetu is an academic decision-support demonstration.
- In-app reports are **not** police FIRs.
- In-app Risk Alerts and SOS records do **not** dispatch police.
- The platform does **not** automatically call 112 or send SMS.
- Notifications shown in the product are **in-app notices**, not mobile push delivery.
- An area with no reports is **unknown**, not proven safe.
- Map points and hotspot scores depend on available, eligible, and verified information.
- Demonstration or sample records must not be confused with verified operational incidents.
- Patrol assignments and municipal referrals in the demo create in-app task records only.

**Emergency reminder:** Call **112** for immediate danger.

---

## Project information

| Detail | Information |
| --- | --- |
| Project name | SurakshaSetu |
| Academic title | Incident Analysis and Hotspot Identification for Security Provision Against Women Harassment in Public Spaces |
| Institution | BMS Institute of Technology & Management |
| Department | Department of MCA |
| Project guide | Dr. M. Sridevi |

### Contributors

| Contributor | Responsibility |
| --- | --- |
| Anusha K. | Analysis and hotspot identification |
| Aman Yadav | Application and dashboard |

Repository: [Anusha-k-ani/SafeHer](https://github.com/Anusha-k-ani/SafeHer)

---

## Future improvements

Realistic next steps that are not presented as completed features:

- Photograph / attachment support for incident reports
- Stronger district-scoped access for authority accounts
- Officer assignment on ordinary incident reports
- Additional live product screenshots and public demo hosting
- Hardened deployment and secrets management for non-demo environments

---

## Documentation

Detailed working notes live under [`Ongoing/docs/`](Ongoing/docs/), including API notes, UI validation, content language guidance, and incident workflow reports.

Mobile/Expo booth guidance: [`Ongoing/EXPO_RUNBOOK.md`](Ongoing/EXPO_RUNBOOK.md)

---

## License

This repository currently has **no project-level license declaration**.

The file at `Ongoing/mobile/LICENSE` belongs to the Expo template dependency notice and should not be read as a license grant for SurakshaSetu itself.

# Role QA matrix (SafeHer mobile)

Run the web app, set `EXPO_PUBLIC_API_BASE_URL`, then verify each role.

| Role | Login kind | Landing | Must work |
|------|------------|---------|-----------|
| public | User | Citizen tabs | Login, signup, incident, streetlight, map, SOS alert, my-reports, notifications, profile, demos |
| supervisor | Authority | Authority tabs | Overview, incidents review, SOS ack/assign, patrol board, lights, exports, audit, settings |
| reviewer | Authority | Authority tabs | Incidents review, SOS board, lights verify, quality |
| patrol | Authority | Patrol list | Task list, acknowledge → respond → arrive → complete, open maps |
| municipal | Authority | Municipal list | Light queue, accept → work → repair → awaiting verification |
| admin | Authority | Authority tabs | All authority tools + Admin analytics from More |

Also verify:

1. Wrong-kind login is rejected (citizen vs authority toggle).
2. Logged-out users can open citizen/authority demos without writing to the API.
3. Bearer smoke: `node scripts/smoke-bearer.mjs`
4. Location permission prompt appears on map / report / SOS.
5. Helpline dial / share sheet opens on a device (not only emulator).

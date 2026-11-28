/**
 * Vertical slice: SOS nearest auto-assign + report verify → patrol follow-up → complete → citizen notice.
 * Usage: node scripts/e2e-vertical-slice.mjs [baseUrl]
 */
const BASE = (process.argv[2] || process.env.SURAKSHA_API_BASE || "http://127.0.0.1:3000").replace(/\/$/, "");

async function login(username) {
  const res = await fetch(`${BASE}/api/suraksha/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password: "suraksha-demo" }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) throw new Error(`login ${username}: ${data.error || res.status}`);
  return data.access_token;
}

async function api(token, path, method = "GET", body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `${method} ${path} → ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function expectDenied(token, path, method, body) {
  try {
    await api(token, path, method, body);
    throw new Error(`expected denial for ${method} ${path}`);
  } catch (e) {
    if (e.status === 401 || e.status === 403 || /not allowed|only a|public login/i.test(e.message)) return;
    throw e;
  }
}

async function main() {
  console.log(`E2E against ${BASE}`);

  const citizen = await login("citizen");
  const reviewer = await login("reviewer");
  const supervisor = await login("supervisor");
  const patrol = await login("patrol");

  await expectDenied(citizen, "/api/suraksha/reports", "PATCH", { id: "INC-0001", status: "verified" });
  await expectDenied(reviewer, "/api/suraksha/sos", "PATCH", {
    id: "SOS-0001",
    action: "assign",
    unit_id: "unit-demo-kalaburagi",
  });
  await expectDenied(patrol, "/api/suraksha/tasks", "POST", {
    type: "Patrol a specified road segment",
    unit_id: "unit-demo-kalaburagi",
    instruction: "should fail",
  });

  // Ensure demo unit is on duty with depot/duty coords for nearest SOS.
  await api(patrol, "/api/suraksha/tasks", "PATCH", {
    action: "availability",
    unit_id: "unit-demo-kalaburagi",
    availability: "available",
    lat: 17.29156,
    lon: 76.85506,
  });

  // Unique beyond toFixed(4) dedupe window so retries never collide with a prior SOS.
  const sosLat = 17.3297 + (Date.now() % 1_000_000) / 1e8;
  const sosLon = 76.8343 + ((Date.now() * 7) % 1_000_000) / 1e8;
  const sosPack = await api(citizen, "/api/suraksha/sos", "POST", { lat: sosLat, lon: sosLon });
  const sosId = sosPack.alert?.id;
  assert(sosId, "sos id missing");
  assert(sosPack.alert.assigned_unit_id === "unit-demo-kalaburagi", "SOS should auto-assign nearest demo unit");
  console.log("sos auto-assigned", sosId, "status", sosPack.alert.status);

  const afterSos = await api(supervisor, "/api/suraksha/tasks");
  const sosTask = (afterSos.tasks || []).find((t) => t.sos_id === sosId);
  assert(sosTask, `patrol/supervisor should have SOS task for ${sosId}; got ${(afterSos.tasks || []).map((t) => t.id + ":" + t.sos_id).join(",") || "none"}`);
  assert(sosTask.unit_id === "unit-demo-kalaburagi", "SOS task unit mismatch");
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: sosTask.id, status: "acknowledged", note: "e2e sos ack" });
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: sosTask.id, status: "responding", note: "e2e" });
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: sosTask.id, status: "arrived", note: "e2e" });
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: sosTask.id, status: "completed", note: "e2e" });
  console.log("sos task completed", sosTask.id);

  await api(patrol, "/api/suraksha/tasks", "PATCH", {
    action: "availability",
    unit_id: "unit-demo-kalaburagi",
    availability: "available",
    lat: 17.29156,
    lon: 76.85506,
  });

  const clientId = `e2e-${Date.now()}`;
  const created = await api(citizen, "/api/suraksha/reports", "POST", {
    category: "Verbal harassment / eve-teasing",
    when: "now",
    description: "E2E vertical slice test report near campus gate.",
    lat: 17.3297,
    lon: 76.8343,
    client_id: clientId,
  });
  const reportId = created.report?.id;
  assert(reportId, "report id missing");
  console.log("created", reportId);

  await api(reviewer, "/api/suraksha/reports", "PATCH", { id: reportId, status: "under_review" });
  await api(reviewer, "/api/suraksha/reports", "PATCH", { id: reportId, status: "verified" });
  console.log("verified", reportId);

  const afterVerify = await api(patrol, "/api/suraksha/tasks");
  const followUp = (afterVerify.tasks || []).find((t) => t.report_id === reportId);
  assert(followUp, "verify should auto-create patrol follow-up task");
  console.log("verify follow-up", followUp.id);

  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: followUp.id, status: "acknowledged", note: "e2e ack" });
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: followUp.id, status: "responding", note: "e2e respond" });
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: followUp.id, status: "arrived", note: "e2e arrive" });
  await api(patrol, "/api/suraksha/tasks", "PATCH", { id: followUp.id, status: "completed", note: "e2e done" });
  console.log("patrol completed", followUp.id);

  const inbox = await api(citizen, "/api/suraksha/inbox");
  const notices = inbox.notices || [];
  assert(notices.length > 0, "citizen should have inbox notices after the slice");
  console.log("citizen notices", notices.length);

  console.log("OK e2e vertical slice");
}

main().catch((err) => {
  console.error("FAIL", err.message || err);
  process.exit(1);
});

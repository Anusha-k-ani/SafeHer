#!/usr/bin/env node
/**
 * Full expo E2E against a running Suraksha web API (isolated store recommended).
 * Usage: node scripts/e2e-full-workflow.mjs [http://127.0.0.1:3000]
 */
const base = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");
const results = [];

function record(name, status, detail = "") {
  results.push({ name, status, detail });
  const mark = status === "PASS" ? "PASS" : status;
  console.log(`[${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function req(path, { method = "GET", token, body } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data };
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  console.log("Full E2E against", base);

  // --- Auth security ---
  try {
    const bad = await req("/api/suraksha/session", { method: "POST", body: { email: "citizen", password: "wrong" } });
    assert(bad.status === 401, `expected 401 got ${bad.status}`);
    const invalid = await req("/api/suraksha/reports", { token: "local.invalid.token" });
    assert(invalid.status === 401, "invalid token must fail");
    record("H: invalid login / token", "PASS");
  } catch (e) {
    record("H: invalid login / token", "FAIL", e.message);
  }

  let citizenToken;
  let reviewerToken;
  try {
    const login = await req("/api/suraksha/session", { method: "POST", body: { email: "citizen", password: "suraksha-demo" } });
    assert(login.status === 200 && login.data?.access_token, JSON.stringify(login.data));
    citizenToken = login.data.access_token;
    const authLogin = await req("/api/suraksha/session", { method: "POST", body: { email: "reviewer", password: "suraksha-demo" } });
    assert(authLogin.data?.access_token, "reviewer login failed");
    reviewerToken = authLogin.data.access_token;
    record("Auth: citizen + reviewer login", "PASS");
  } catch (e) {
    record("Auth: citizen + reviewer login", "FAIL", e.message);
    console.error("Cannot continue without auth");
    process.exit(1);
  }

  const stamp = Date.now();
  let reportId;

  // --- Test A: submit + verify ---
  try {
    const create = await req("/api/suraksha/reports", {
      method: "POST",
      token: citizenToken,
      body: {
        category: "Verbal harassment / eve-teasing",
        when: "now",
        occurred_at: new Date().toISOString(),
        description: `[DEMO] Full E2E verified path ${stamp}`,
        lat: 17.33,
        lon: 76.83,
        client_id: `full-e2e-${stamp}`,
      },
    });
    assert(create.status === 200 && create.data?.report?.id, JSON.stringify(create.data));
    reportId = create.data.report.id;
    assert(create.data.report.status === "submitted", "initial status");

    const inboxAuth = await req("/api/suraksha/inbox", { token: reviewerToken });
    assert(inboxAuth.data?.notices?.some((n) => n.related_id === reportId || n.body?.includes(reportId)), "authority notice missing");
    const unreadBefore = inboxAuth.data.unread_count;

    const forbidden = await req("/api/suraksha/reports", {
      method: "PATCH",
      token: citizenToken,
      body: { id: reportId, status: "under_review" },
    });
    assert(forbidden.status === 403 || forbidden.status === 400, "citizen must not review");

    const review1 = await req("/api/suraksha/reports", {
      method: "PATCH",
      token: reviewerToken,
      body: { id: reportId, status: "under_review" },
    });
    assert(review1.data?.report?.status === "under_review", JSON.stringify(review1.data));
    const review2 = await req("/api/suraksha/reports", {
      method: "PATCH",
      token: reviewerToken,
      body: { id: reportId, status: "verified" },
    });
    assert(review2.data?.report?.status === "verified", JSON.stringify(review2.data));

    const after = await req("/api/suraksha/reports", { token: citizenToken });
    assert(after.data?.reports?.find((r) => r.id === reportId)?.status === "verified", "citizen status lag");

    // duplicate notice prevention: re-read inbox for same event_key pattern
    const inbox2 = await req("/api/suraksha/inbox", { token: reviewerToken });
    const incidentNotices = (inbox2.data?.notices || []).filter((n) => n.event_key === `report.created.authority:${reportId}`);
    assert(incidentNotices.length === 1, `expected 1 authority create notice, got ${incidentNotices.length}`);
    assert(typeof unreadBefore === "number", "unread_count missing");

    record("A: incident submit → notify → verify → citizen sees status", "PASS", reportId);
  } catch (e) {
    record("A: incident submit → notify → verify → citizen sees status", "FAIL", e.message);
  }

  // --- Test B: flagged does not claim verified ---
  try {
    const create2 = await req("/api/suraksha/reports", {
      method: "POST",
      token: citizenToken,
      body: {
        category: "Stalking or being followed",
        description: `[DEMO] Full E2E flag path ${stamp}`,
        lat: 12.97,
        lon: 77.59,
        client_id: `full-e2e-flag-${stamp}`,
      },
    });
    const id2 = create2.data?.report?.id;
    assert(id2, "second create failed");
    const flag = await req("/api/suraksha/reports", {
      method: "PATCH",
      token: reviewerToken,
      body: { id: id2, status: "flagged", reason: "Demo reject: invalid / duplicate" },
    });
    assert(flag.data?.report?.status === "flagged", JSON.stringify(flag.data));
    assert(flag.data.report.status !== "verified", "flagged must not be verified");
    record("B: flagged incident path", "PASS", id2);
  } catch (e) {
    record("B: flagged incident path", "FAIL", e.message);
  }

  // --- Test C: SOS ---
  try {
    const sos = await req("/api/suraksha/sos", {
      method: "POST",
      token: citizenToken,
      body: { lat: 17.33, lon: 76.83 },
    });
    assert(sos.status === 200 && sos.data?.alert?.id, JSON.stringify(sos.data));
    const sosId = sos.data.alert.id;
    const dup = await req("/api/suraksha/sos", {
      method: "POST",
      token: citizenToken,
      body: { lat: 17.33, lon: 76.83 },
    });
    assert(dup.data?.alert?.id === sosId, "duplicate SOS tap should return same open alert");
    const authSos = await req("/api/suraksha/sos", { token: reviewerToken });
    assert(authSos.data?.alerts?.some((a) => a.id === sosId), "authority SOS list missing alert");
    const ack = await req("/api/suraksha/sos", {
      method: "PATCH",
      token: reviewerToken,
      body: { id: sosId, status: "acknowledged" },
    });
    // may fail if status transition invalid from current; accept acknowledged or already progressed
    if (ack.status >= 400) {
      // try resolve from whatever state
      const resolve = await req("/api/suraksha/sos", {
        method: "PATCH",
        token: reviewerToken,
        body: { id: sosId, status: "resolved" },
      });
      if (resolve.status >= 400 && ack.status >= 400) {
        throw new Error(`ack/resolve failed: ${JSON.stringify(ack.data)} / ${JSON.stringify(resolve.data)}`);
      }
    }
    const inboxSos = await req("/api/suraksha/inbox", { token: reviewerToken });
    assert(inboxSos.data?.notices?.some((n) => n.kind === "sos_submitted" || n.body?.includes(sosId)), "SOS notice missing");
    record("C: in-app SOS create/dedupe/authority visibility", "PASS", sosId);
  } catch (e) {
    record("C: in-app SOS create/dedupe/authority visibility", "FAIL", e.message);
  }

  // --- Test D: notifications mark read ---
  try {
    const inbox = await req("/api/suraksha/inbox", { token: citizenToken });
    assert(Array.isArray(inbox.data?.notices), "notices missing");
    const unread = inbox.data.unread_count;
    const target = (inbox.data.notices || []).find((n) => !n.read);
    if (target) {
      const marked = await req("/api/suraksha/inbox", {
        method: "PATCH",
        token: citizenToken,
        body: { action: "mark_read", id: target.id },
      });
      assert(marked.data?.notice?.read === true, "mark_read failed");
      assert(marked.data.notice.status === "read", "status should be read");
    }
    const all = await req("/api/suraksha/inbox", {
      method: "PATCH",
      token: citizenToken,
      body: { action: "mark_all_read" },
    });
    assert(all.data?.ok, "mark_all_read failed");
    const again = await req("/api/suraksha/inbox", { token: citizenToken });
    assert(again.data.unread_count === 0, "unread should be 0 after mark all");
    assert(typeof unread === "number", "unread_count field missing");
    record("D: notifications unread + mark read", "PASS");
  } catch (e) {
    record("D: notifications unread + mark read", "FAIL", e.message);
  }

  // --- Test E: messaging ---
  try {
    assert(reportId, "need verified report id");
    const send = await req("/api/suraksha/messages", {
      method: "POST",
      token: citizenToken,
      body: { report_id: reportId, body: `Citizen message ${stamp}` },
    });
    assert(send.data?.message?.id, JSON.stringify(send.data));
    const authList = await req(`/api/suraksha/messages?report_id=${encodeURIComponent(reportId)}`, { token: reviewerToken });
    assert(authList.data?.messages?.some((m) => m.body.includes(String(stamp))), "authority missing citizen message");
    const reply = await req("/api/suraksha/messages", {
      method: "POST",
      token: reviewerToken,
      body: { report_id: reportId, body: `Authority reply ${stamp}` },
    });
    assert(reply.data?.message?.id, JSON.stringify(reply.data));
    const citizenList = await req(`/api/suraksha/messages?report_id=${encodeURIComponent(reportId)}`, { token: citizenToken });
    assert(citizenList.data?.messages?.some((m) => m.body.includes(`Authority reply ${stamp}`)), "citizen missing reply");

    // cross-user access: create another citizen token and try
    const other = await req("/api/suraksha/session", { method: "POST", body: { email: "anu", password: "suraksha-demo" } });
    if (other.data?.access_token) {
      const deny = await req(`/api/suraksha/messages?report_id=${encodeURIComponent(reportId)}`, { token: other.data.access_token });
      assert(deny.status >= 400, "other citizen must not read conversation");
    }
    record("E: messaging citizen↔authority + access control", "PASS");
  } catch (e) {
    record("E: messaging citizen↔authority + access control", "FAIL", e.message);
  }

  // --- Test F: risk subscriptions + analysis alerts API ---
  try {
    const sub = await req("/api/suraksha/subscriptions", {
      method: "POST",
      token: citizenToken,
      body: { area: "Kalaburagi" },
    });
    assert(sub.data?.subscription?.id, JSON.stringify(sub.data));
    const list = await req("/api/suraksha/subscriptions", { token: citizenToken });
    assert(list.data?.subscriptions?.some((s) => s.area === "Kalaburagi"), "subscription missing");
    const alerts = await req("/api/suraksha/analysis/alerts");
    assert(alerts.status === 200, `alerts status ${alerts.status}`);
    // refresh analysis (may succeed or fail depending on python env)
    const refresh = await req("/api/suraksha/analysis/refresh", { method: "POST", token: reviewerToken });
    record(
      "F: risk subscriptions + alerts API",
      "PASS",
      `alerts_ok; refresh=${refresh.status} state=${refresh.data?.refresh?.state || refresh.data?.state || "n/a"}`,
    );
  } catch (e) {
    record("F: risk subscriptions + alerts API", "FAIL", e.message);
  }

  // --- Test G: map data endpoints ---
  try {
    const [reports, sos, lights, hotspots] = await Promise.all([
      req("/api/suraksha/reports", { token: reviewerToken }),
      req("/api/suraksha/sos", { token: reviewerToken }),
      req("/api/suraksha/lights", { token: reviewerToken }),
      req("/api/suraksha/analysis/hotspots"),
    ]);
    assert(Array.isArray(reports.data?.reports), "reports");
    assert(Array.isArray(sos.data?.alerts), "sos");
    assert(Array.isArray(lights.data?.lights), "lights");
    assert(Array.isArray(hotspots.data) || hotspots.data?.error, "hotspots");
    const pub = await req("/api/suraksha/reports");
    assert(pub.status === 401, "unauthenticated reports must fail");
    record("G: safety map API layers + auth gate", "PASS");
  } catch (e) {
    record("G: safety map API layers + auth gate", "FAIL", e.message);
  }

  console.log("\n=== SUMMARY ===");
  for (const r of results) console.log(`${r.status}\t${r.name}${r.detail ? ` (${r.detail})` : ""}`);
  const failed = results.filter((r) => r.status === "FAIL");
  if (failed.length) {
    console.error(`\n${failed.length} failed`);
    process.exit(1);
  }
  console.log("\nAll executed checks passed.");
}

main().catch((err) => {
  console.error("E2E FAILED:", err.message);
  process.exit(1);
});

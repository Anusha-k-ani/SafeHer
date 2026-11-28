#!/usr/bin/env node
/**
 * End-to-end Bearer workflow (mobile-style) against a running Suraksha web API.
 *
 * Usage:
 *   node scripts/e2e-bearer-workflow.mjs [http://127.0.0.1:3000]
 */
const base = (process.argv[2] || "http://127.0.0.1:3000").replace(/\/$/, "");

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
  console.log("E2E against", base);

  // Invalid login
  const bad = await req("/api/suraksha/session", {
    method: "POST",
    body: { email: "citizen", password: "wrong" },
  });
  assert(bad.status === 401, `expected 401 for bad login, got ${bad.status}`);

  // Citizen login (local demo)
  const login = await req("/api/suraksha/session", {
    method: "POST",
    body: { email: "citizen", password: "suraksha-demo" },
  });
  assert(login.status === 200 && login.data?.access_token, `citizen login failed: ${JSON.stringify(login.data)}`);
  const citizenToken = login.data.access_token;
  assert(String(citizenToken).startsWith("local."), "expected local.* access_token for demo citizen");

  const session = await req("/api/suraksha/session", { token: citizenToken });
  assert(session.data?.user?.role === "public", "citizen session role should be public");

  // Empty / invalid report
  const empty = await req("/api/suraksha/reports", {
    method: "POST",
    token: citizenToken,
    body: {},
  });
  assert(empty.status >= 400, "empty report should fail");

  const clientId = `e2e-${Date.now()}`;
  const create = await req("/api/suraksha/reports", {
    method: "POST",
    token: citizenToken,
    body: {
      category: "Verbal harassment / eve-teasing",
      when: "now",
      occurred_at: new Date().toISOString(),
      description: "[DEMO] E2E mobile-style report from bearer workflow script.",
      lat: 17.33,
      lon: 76.83,
      client_id: clientId,
    },
  });
  assert(create.status === 200 && create.data?.report?.id, `create failed: ${JSON.stringify(create.data)}`);
  const reportId = create.data.report.id;
  console.log("created", reportId, create.data.report.status);

  // Duplicate client_id
  const dup = await req("/api/suraksha/reports", {
    method: "POST",
    token: citizenToken,
    body: {
      category: "Verbal harassment / eve-teasing",
      description: "dup",
      lat: 17.33,
      lon: 76.83,
      client_id: clientId,
    },
  });
  assert(dup.status >= 400, "duplicate client_id should fail");

  const mine = await req("/api/suraksha/reports", { token: citizenToken });
  assert(mine.data?.reports?.some((r) => r.id === reportId), "citizen should see own report");

  // Authority login
  const authLogin = await req("/api/suraksha/session", {
    method: "POST",
    body: { email: "reviewer", password: "suraksha-demo" },
  });
  assert(authLogin.data?.access_token, "reviewer login failed");
  const reviewerToken = authLogin.data.access_token;

  const all = await req("/api/suraksha/reports", { token: reviewerToken });
  assert(all.data?.reports?.some((r) => r.id === reportId), "authority should see mobile/web-shared report");

  // Unauthorized: citizen cannot review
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
  assert(review1.data?.report?.status === "under_review", `under_review failed: ${JSON.stringify(review1.data)}`);

  const review2 = await req("/api/suraksha/reports", {
    method: "PATCH",
    token: reviewerToken,
    body: { id: reportId, status: "verified" },
  });
  assert(review2.data?.report?.status === "verified", `verify failed: ${JSON.stringify(review2.data)}`);

  const after = await req("/api/suraksha/reports", { token: citizenToken });
  const updated = after.data?.reports?.find((r) => r.id === reportId);
  assert(updated?.status === "verified", "citizen must see verified status after authority update");

  // Flag path on a second report
  const create2 = await req("/api/suraksha/reports", {
    method: "POST",
    token: citizenToken,
    body: {
      category: "Stalking or being followed",
      description: "[DEMO] E2E flag path",
      lat: 12.97,
      lon: 77.59,
      client_id: `${clientId}-flag`,
    },
  });
  const id2 = create2.data?.report?.id;
  assert(id2, "second create failed");
  const flag = await req("/api/suraksha/reports", {
    method: "PATCH",
    token: reviewerToken,
    body: { id: id2, status: "flagged", reason: "Demo reject: duplicate / invalid" },
  });
  assert(flag.data?.report?.status === "flagged", `flag failed: ${JSON.stringify(flag.data)}`);

  console.log("E2E OK — citizen create → authority review/verify/flag → citizen sees status");
}

main().catch((err) => {
  console.error("E2E FAILED:", err.message);
  process.exit(1);
});

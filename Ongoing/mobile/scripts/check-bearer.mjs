/**
 * Runnable Bearer-auth smoke check against the Suraksha web API.
 *
 * Usage:
 *   API_BASE=http://127.0.0.1:3000 SURAKSHA_EMAIL=you@example.com SURAKSHA_PASSWORD=secret node scripts/check-bearer.mjs
 */
const base = (process.env.API_BASE || process.env.EXPO_PUBLIC_API_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const email = process.env.SURAKSHA_EMAIL || "";
const password = process.env.SURAKSHA_PASSWORD || "";

function assert(cond, msg) {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
}

async function main() {
  assert(email && password, "Set SURAKSHA_EMAIL and SURAKSHA_PASSWORD");

  const loginRes = await fetch(`${base}/api/suraksha/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const login = await loginRes.json();
  assert(loginRes.ok, login.error || `login HTTP ${loginRes.status}`);
  assert(login.access_token, "login JSON must include access_token for mobile");

  const meRes = await fetch(`${base}/api/suraksha/session`, {
    headers: { Authorization: `Bearer ${login.access_token}` },
  });
  const me = await meRes.json();
  assert(meRes.ok && me.user, "Bearer session GET must return user");

  const inboxRes = await fetch(`${base}/api/suraksha/inbox`, {
    headers: { Authorization: `Bearer ${login.access_token}` },
  });
  assert(inboxRes.ok, `inbox failed: ${inboxRes.status}`);

  console.log("OK bearer auth for", me.user.role, me.user.username || me.user.name);
}

main().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});

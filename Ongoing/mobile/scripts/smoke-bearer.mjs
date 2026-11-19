/**
 * Smoke-check Suraksha Bearer auth against the web API.
 *
 * Usage:
 *   API_BASE_URL=http://localhost:3000 SMOKE_EMAIL=you@example.com SMOKE_PASSWORD=secret node scripts/smoke-bearer.mjs
 */
const base = (process.env.API_BASE_URL || process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const email = process.env.SMOKE_EMAIL || "";
const password = process.env.SMOKE_PASSWORD || "";

if (!email || !password) {
  console.error("Set SMOKE_EMAIL and SMOKE_PASSWORD");
  process.exit(1);
}

async function main() {
  const loginRes = await fetch(`${base}/api/suraksha/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const login = await loginRes.json();
  if (!loginRes.ok || !login.access_token) {
    throw new Error(`Login failed: ${login.error || loginRes.status}`);
  }

  const sessionRes = await fetch(`${base}/api/suraksha/session`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${login.access_token}`,
      "X-Refresh-Token": login.refresh_token || "",
    },
  });
  const session = await sessionRes.json();
  if (!sessionRes.ok || !session.user) {
    throw new Error(`Bearer session failed: ${session.error || sessionRes.status}`);
  }

  console.log("OK", {
    role: session.user.role,
    username: session.user.username,
    name: session.user.name,
  });
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { DEMO_USERS, homeFor, type Role } from "./domain";

export type AccountOverride = {
  role?: Role;
  disabled?: boolean;
  name?: string;
};

type AccountFile = { overrides: Record<string, AccountOverride> };

const AUTHORITY_ROLES: Role[] = ["supervisor", "reviewer", "patrol", "municipal", "admin"];

function filePath(): string {
  if (process.env.SURAKSHA_ACCOUNTS) return process.env.SURAKSHA_ACCOUNTS;
  if (process.env.VERCEL) return path.join("/tmp", "suraksha-accounts.json");
  return path.join(process.cwd(), "data", "suraksha-accounts.json");
}

type Bag = { overrides: Record<string, AccountOverride>; loaded: boolean };
const g = globalThis as typeof globalThis & { __surakshaAccounts?: Bag };
function bag(): Bag {
  if (!g.__surakshaAccounts) g.__surakshaAccounts = { overrides: {}, loaded: false };
  return g.__surakshaAccounts;
}

function ensureLoaded() {
  const b = bag();
  if (b.loaded) return;
  b.loaded = true;
  const file = filePath();
  if (!existsSync(file)) return;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as AccountFile;
    b.overrides = parsed.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {};
  } catch {
    b.overrides = {};
  }
}

function persist() {
  const b = bag();
  const file = filePath();
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify({ overrides: b.overrides }, null, 2));
  renameSync(tmp, file);
}

export function listAuthorityAccounts() {
  ensureLoaded();
  const b = bag();
  return DEMO_USERS.filter((u) => u.role !== "public").map((u) => {
    const ov = b.overrides[u.id] || {};
    const role = (ov.role || u.role) as Role;
    return {
      id: u.id,
      username: u.username,
      name: ov.name || u.name,
      role,
      disabled: Boolean(ov.disabled),
      home: homeFor(role),
      source: "demo" as const,
    };
  });
}

export function resolveDemoUser(base: { id: string; name: string; username: string; role: Role; password: string }) {
  ensureLoaded();
  const ov = bag().overrides[base.id];
  if (ov?.disabled) return null;
  return {
    id: base.id,
    name: ov?.name || base.name,
    role: (ov?.role || base.role) as Role,
    username: base.username,
    home: homeFor((ov?.role || base.role) as Role),
  };
}

export function applyLocalSessionOverrides(session: {
  id: string;
  name: string;
  role: Role;
  username: string;
  accessToken: string;
}) {
  ensureLoaded();
  const ov = bag().overrides[session.id];
  if (!ov) return session;
  if (ov.disabled) return null;
  return {
    ...session,
    name: ov.name || session.name,
    role: (ov.role || session.role) as Role,
  };
}

export function updateAuthorityAccount(
  actorId: string,
  userId: string,
  patch: { role?: Role; disabled?: boolean; name?: string },
) {
  ensureLoaded();
  const base = DEMO_USERS.find((u) => u.id === userId);
  if (!base) throw new Error("Account not found.");
  if (base.role === "public" && !patch.role) throw new Error("Citizen accounts are not managed here.");
  if (userId === actorId && patch.disabled) throw new Error("You cannot disable your own account.");
  if (userId === actorId && patch.role && patch.role !== "admin") {
    throw new Error("You cannot remove your own admin role.");
  }
  if (patch.role && !AUTHORITY_ROLES.includes(patch.role)) {
    throw new Error("Role must be supervisor, reviewer, patrol, municipal, or admin.");
  }
  const b = bag();
  const prev = b.overrides[userId] || {};
  b.overrides[userId] = {
    ...prev,
    ...(patch.role ? { role: patch.role } : {}),
    ...(typeof patch.disabled === "boolean" ? { disabled: patch.disabled } : {}),
    ...(patch.name ? { name: patch.name.slice(0, 80) } : {}),
  };
  persist();
  return listAuthorityAccounts().find((a) => a.id === userId)!;
}

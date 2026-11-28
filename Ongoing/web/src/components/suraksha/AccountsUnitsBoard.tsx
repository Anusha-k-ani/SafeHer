"use client";

import { useCallback, useEffect, useState } from "react";

type Account = { id: string; username: string; name: string; role: string; disabled: boolean; home: string };
type Unit = {
  id: string;
  name: string;
  district: string;
  member_user_id: string;
  availability: string;
  last_latitude: number | null;
  last_longitude: number | null;
};

const ROLES = ["supervisor", "reviewer", "patrol", "municipal", "admin"] as const;

async function api(path: string, method = "GET", body?: unknown) {
  const res = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function AccountsUnitsBoard() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [district, setDistrict] = useState("Kalaburagi");
  const [member, setMember] = useState("u-patrol");
  const [lat, setLat] = useState("17.29156");
  const [lon, setLon] = useState("76.85506");

  const load = useCallback(async () => {
    const [a, u] = await Promise.all([api("/api/suraksha/admin/accounts"), api("/api/suraksha/admin/units")]);
    setAccounts(a.accounts || []);
    setUnits(u.units || []);
  }, []);

  useEffect(() => {
    void load().catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [load]);

  async function patchAccount(id: string, patch: { role?: string; disabled?: boolean }) {
    setError("");
    setMessage("");
    try {
      await api("/api/suraksha/admin/accounts", "PATCH", { id, ...patch });
      setMessage("Account updated. Role changes apply on the next request.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    }
  }

  async function createUnit() {
    setError("");
    setMessage("");
    try {
      await api("/api/suraksha/admin/units", "POST", {
        name,
        district,
        member_user_id: member,
        last_latitude: Number(lat),
        last_longitude: Number(lon),
      });
      setMessage("Patrol unit created.");
      setName("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create unit");
    }
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <p className="text-sm text-[var(--muted)]">
        Demo authority accounts and patrol units. Binding a unit to a patrol user keeps nearest-SOS and task filters working. This does not create CAD radio accounts.
      </p>
      {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p> : null}
      {message ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p> : null}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--navy)]">Authority accounts</h2>
        {accounts.map((account) => (
          <article key={account.id} className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{account.name}</strong> · @{account.username}
                <p className="text-xs text-[var(--muted)]">{account.id} · home {account.home}</p>
              </div>
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${account.disabled ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"}`}>
                {account.disabled ? "Disabled" : "Active"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <select
                className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={account.role}
                onChange={(e) => void patchAccount(account.id, { role: e.target.value })}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
              <button
                type="button"
                className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold"
                onClick={() => void patchAccount(account.id, { disabled: !account.disabled })}
              >
                {account.disabled ? "Enable" : "Disable"}
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--navy)]">Patrol units</h2>
        {units.map((unit) => (
          <article key={unit.id} className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm shadow-sm">
            <strong>{unit.name}</strong> · {unit.district} · {unit.availability}
            <p className="text-xs text-[var(--muted)]">{unit.id} · member {unit.member_user_id}</p>
            {unit.last_latitude != null && unit.last_longitude != null ? (
              <p className="text-xs text-[var(--muted)]">Depot/duty: {unit.last_latitude.toFixed(4)}, {unit.last_longitude.toFixed(4)}</p>
            ) : null}
            <div className="mt-2 flex flex-wrap gap-2">
              <select
                className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={unit.member_user_id}
                onChange={(e) =>
                  void api("/api/suraksha/admin/units", "PATCH", { id: unit.id, member_user_id: e.target.value })
                    .then(load)
                    .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                }
              >
                {accounts.filter((a) => a.role === "patrol" || a.id === unit.member_user_id).map((a) => (
                  <option key={a.id} value={a.id}>{a.username} ({a.id})</option>
                ))}
              </select>
            </div>
          </article>
        ))}

        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-4">
          <h3 className="text-sm font-semibold text-[var(--navy)]">Create unit</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input className="rounded-xl border px-3 py-2 text-sm" placeholder="Unit name" value={name} onChange={(e) => setName(e.target.value)} />
            <input className="rounded-xl border px-3 py-2 text-sm" placeholder="District" value={district} onChange={(e) => setDistrict(e.target.value)} />
            <select className="rounded-xl border px-3 py-2 text-sm" value={member} onChange={(e) => setMember(e.target.value)}>
              {accounts.filter((a) => a.role === "patrol").map((a) => (
                <option key={a.id} value={a.id}>{a.username}</option>
              ))}
              {!accounts.some((a) => a.role === "patrol") ? <option value="u-patrol">u-patrol</option> : null}
            </select>
            <div className="flex gap-2">
              <input className="w-full rounded-xl border px-3 py-2 text-sm" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="lat" />
              <input className="w-full rounded-xl border px-3 py-2 text-sm" value={lon} onChange={(e) => setLon(e.target.value)} placeholder="lon" />
            </div>
          </div>
          <button type="button" className="mt-3 rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-semibold text-white" onClick={() => void createUnit()}>
            Create patrol unit
          </button>
        </div>
      </section>
    </div>
  );
}

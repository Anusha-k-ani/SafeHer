"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Refresh = {
  state?: string;
  last_success_at?: string | null;
  error?: string | null;
  note?: string;
};

type Mode = {
  demo_auth?: boolean;
  pg_store?: boolean;
  rate_limit_memory?: boolean;
};

const EXPORT_KINDS = [
  "incidents",
  "sos",
  "tasks",
  "lights",
  "audit",
  "hotspots",
  "coverage",
] as const;

export function AdminDataControl() {
  const [refresh, setRefresh] = useState<Refresh>({});
  const [mode, setMode] = useState<Mode>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [refreshRes, modeRes] = await Promise.all([
      fetch("/api/suraksha/analysis/refresh", { cache: "no-store" }),
      fetch("/api/suraksha/admin/reset", { cache: "no-store" }),
    ]);
    const refreshData = await refreshRes.json();
    if (refreshRes.ok) setRefresh(refreshData.refresh || {});
    const modeData = await modeRes.json();
    if (modeRes.ok) setMode(modeData.mode || {});
  }, []);

  useEffect(() => {
    void load().catch(() => undefined);
  }, [load]);

  async function runRefresh() {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/suraksha/analysis/refresh", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Refresh failed");
      setRefresh(data.refresh || {});
      setMessage(data.note || "Safety information update started.");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Refresh failed");
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/suraksha/import", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setMessage(
        data.imported
          ? `Imported ops snapshot${data.path ? ` from ${data.path}` : ""}.`
          : "Postgres already had ops rows — no import needed.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  async function runReset() {
    if (!window.confirm("Reset the operational store to the demo seed?\n\nThis clears reports, SOS, tasks, notices, and audit history in the ops store. Analysis JSON files are kept. Type RESET next.")) return;
    const confirm = window.prompt('Type RESET to confirm demo store wipe:');
    if (confirm !== "RESET") {
      setMessage("Reset cancelled.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/suraksha/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: "RESET" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setMessage(data.note || "Operational store reset.");
      await load();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  }

  async function download(kind: string) {
    setMessage("");
    const res = await fetch(`/api/suraksha/exports?kind=${kind}`);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "Export failed");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `suraksha-${kind}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const cards = [
    { href: "/authority/incidents", title: "Reports", body: "Review, verify, and message on citizen incident submissions." },
    { href: "/authority/alerts?view=sos", title: "Emergency reports", body: "Acknowledge, assign nearest unit, cancel, escalate, or resolve in-app SOS." },
    { href: "/authority/patrol", title: "Patrol management", body: "Unit duty, reassign, cancel, and create patrol tasks." },
    { href: "/authority/accounts", title: "Accounts & Units", body: "Authority roles and patrol unit membership." },
    { href: "/authority/audit", title: "Audit logs", body: "Filter and export recent authority actions." },
    { href: "/authority/exports", title: "Exports", body: "CSV downloads for incidents, SOS, tasks, lights, audit." },
    { href: "/admin/dashboard", title: "Street-safety analytics", body: "Read-only OSM analytics portal (separate from ops)." },
    { href: "/municipal", title: "Municipal work", body: "Streetlight / infrastructure civic workflow." },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <h2 className="text-xl font-bold text-[var(--navy)]">Admin Control</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Platform ops for SurakshaSetu authorities. This does not call 112 or replace live CAD.
        </p>
      </div>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--navy)]">Runtime mode</h3>
        <ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">
          <li>Demo auth: <strong className="text-[var(--navy)]">{mode.demo_auth ? "on" : "off"}</strong></li>
          <li>Postgres ops store: <strong className="text-[var(--navy)]">{mode.pg_store ? "on" : "file/memory"}</strong></li>
          <li>Rate limit: <strong className="text-[var(--navy)]">{mode.rate_limit_memory ? "memory (demo-safe)" : "shared Postgres"}</strong></li>
        </ul>
        <p className="mt-2 text-xs text-[var(--muted)]">
          Scoring rules for hotspots stay in Module1 analysis. Officers verify reports; analysis refresh republishes hotspots and Risk Alerts.
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--navy)]">Safety analysis</h3>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Status: <strong className="text-[var(--navy)]">{refresh.state || "ready"}</strong>
          {refresh.last_success_at ? <> · Last success: {refresh.last_success_at}</> : null}
        </p>
        {refresh.error ? <p className="mt-1 text-sm text-red-600">{refresh.error}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={() => void runRefresh()}>
            {busy ? "Working…" : "Update safety information"}
          </button>
          <button type="button" disabled={busy} className="rounded-xl border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50" onClick={() => void runImport()}>
            Import ops into Postgres
          </button>
          <button type="button" disabled={busy} className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 disabled:opacity-50" onClick={() => void runReset()}>
            Reset demo ops store
          </button>
          <button type="button" disabled={busy} className="rounded-xl border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50" onClick={() => void load()}>
            Refresh status
          </button>
        </div>
        {message ? <p className="mt-3 text-sm text-teal-800">{message}</p> : null}
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-[var(--navy)]">Quick exports</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXPORT_KINDS.map((kind) => (
            <button key={kind} type="button" className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold" onClick={() => void download(kind)}>
              {kind}.csv
            </button>
          ))}
          <Link href="/authority/audit" className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-semibold">
            Open audit
          </Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm transition hover:border-indigo-300">
            <h3 className="text-sm font-bold text-[var(--navy)]">{card.title}</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">{card.body}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";

type AuditRow = { id: string; at: string; actor_id: string; action: string; target: string; detail: string };

export function AuditBoard() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [error, setError] = useState("");
  const [actor, setActor] = useState("");
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    fetch("/api/suraksha/inbox")
      .then((r) => r.json())
      .then((d) => {
        if (!d.ok) setError(d.error || "Sign in required");
        else setRows(d.audit || []);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load audit"));
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (actor && !row.actor_id.toLowerCase().includes(actor.toLowerCase())) return false;
      if (action && !row.action.toLowerCase().includes(action.toLowerCase())) return false;
      if (from && row.at.slice(0, 10) < from) return false;
      if (to && row.at.slice(0, 10) > to) return false;
      return true;
    });
  }, [rows, actor, action, from, to]);

  return (
    <main className="space-y-4 p-4 sm:p-6">
      <p className="text-sm text-[var(--muted)]">Recent authority actions from the operational store. Citizens cannot read this list.</p>
      <div className="flex flex-wrap gap-2">
        <input className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm" placeholder="Filter actor" value={actor} onChange={(e) => setActor(e.target.value)} />
        <input className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm" placeholder="Filter action" value={action} onChange={(e) => setAction(e.target.value)} />
        <input type="date" className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm" value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm" value={to} onChange={(e) => setTo(e.target.value)} />
        <a className="rounded-xl bg-[var(--navy)] px-4 py-2 text-sm font-semibold text-white" href="/api/suraksha/exports?kind=audit">
          Download CSV
        </a>
      </div>
      {error ? <p className="text-sm text-[#B42318]">{error}</p> : null}
      {filtered.map((row) => (
        <article key={row.id} className="rounded-xl border bg-white p-4 text-sm">
          <strong>{row.action}</strong> · {row.target}
          <p className="mt-1 text-[#64748B]">{row.detail}</p>
          <p className="mt-1 text-xs">{row.at} · {row.actor_id}</p>
        </article>
      ))}
      {filtered.length === 0 && !error ? <p className="text-sm text-[#64748B]">No audit rows match these filters.</p> : null}
    </main>
  );
}

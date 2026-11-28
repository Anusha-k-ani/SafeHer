"use client";

import { useState } from "react";

const KINDS = [
  { id: "incidents", label: "Incident summary CSV" },
  { id: "sos", label: "Emergency reports CSV" },
  { id: "tasks", label: "Patrol tasks CSV" },
  { id: "lights", label: "Infrastructure CSV" },
  { id: "audit", label: "Audit log CSV" },
  { id: "hotspots", label: "Hotspot cells CSV" },
  { id: "coverage", label: "Coverage CSV" },
] as const;

export function ExportsBoard() {
  const [message, setMessage] = useState("");
  async function download(kind: string) {
    setMessage("");
    const res = await fetch(`/api/suraksha/exports?kind=${kind}`);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "Export is not available for this role.");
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
  return (
    <main className="space-y-4 p-4 sm:p-6">
      <p className="text-sm text-[var(--muted)]">
        CSV is built from the current store and published analysis files. Private citizen identity fields are not included.
      </p>
      <div className="flex flex-wrap gap-2">
        {KINDS.map((kind) => (
          <button
            key={kind.id}
            type="button"
            className="rounded-xl border border-[var(--border)] bg-white px-4 py-2 text-sm font-semibold text-[var(--navy)] hover:border-indigo-300"
            onClick={() => void download(kind.id)}
          >
            {kind.label}
          </button>
        ))}
      </div>
      {message ? <p className="text-sm text-[#B42318]">{message}</p> : null}
    </main>
  );
}

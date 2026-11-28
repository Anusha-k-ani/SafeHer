"use client";

import { useEffect, useState } from "react";

const KEY = "suraksha.jurisdiction";

const SEED = [
  { id: "state-karnataka", label: "Karnataka (state)" },
  { id: "district-kalaburagi", label: "Kalaburagi" },
  { id: "district-bengaluru-urban", label: "Bengaluru Urban" },
  { id: "station-demo-kalaburagi", label: "Demo Station Kalaburagi" },
];

/** Soft scope for operators — station filtering ships later without a rewrite. */
export function JurisdictionBar() {
  const [value, setValue] = useState(SEED[1].id);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && SEED.some((s) => s.id === saved)) setValue(saved);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm shadow-sm">
      <span className="font-semibold text-[var(--navy)]">Jurisdiction</span>
      <select
        className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1.5"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          try {
            localStorage.setItem(KEY, e.target.value);
          } catch {
            /* ignore */
          }
        }}
      >
        {SEED.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <span className="text-xs text-[var(--muted)]">Demo seed — later used for station scoping.</span>
    </div>
  );
}

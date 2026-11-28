"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Hotspot = { district?: string; area?: string; report_count?: number; risk_level?: string; evidence_category?: string };

export default function DistrictsPage() {
  const [rows, setRows] = useState<Hotspot[]>([]);
  const [coverage, setCoverage] = useState<{
    districts_with_classified_rows?: number;
    districts_in_state?: number;
    geographic_coverage_note?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const [hotRes, covRes] = await Promise.all([
          fetch("/api/suraksha/analysis/hotspots", { cache: "no-store" }),
          fetch("/api/suraksha/analysis/coverage", { cache: "no-store" }),
        ]);
        const hot = await hotRes.json().catch(() => []);
        const cov = await covRes.json().catch(() => null);
        if (cancelled) return;
        if (!hotRes.ok) setError("Hotspot analysis is not available yet.");
        setRows(Array.isArray(hot) ? hot : Array.isArray(hot?.hotspots) ? hot.hotspots : []);
        setCoverage(cov && typeof cov === "object" ? cov : null);
      } catch {
        if (!cancelled) setError("Could not load district summary.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const byDistrict = new Map<string, { count: number; reports: number }>();
  for (const row of rows) {
    const name = row.district || row.area || "unlabelled";
    const cur = byDistrict.get(name) || { count: 0, reports: 0 };
    cur.count += 1;
    cur.reports += row.report_count || 0;
    byDistrict.set(name, cur);
  }
  const ranked = [...byDistrict.entries()].sort((a, b) => b[1].reports - a[1].reports);

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <p className="text-sm text-[var(--muted)]">
        These counts summarise safety hotspots by district. They are not a street-level risk score.{" "}
        {coverage?.geographic_coverage_note}
      </p>
      <p className="text-sm text-[var(--navy)]">
        Districts with hotspot data:{" "}
        <strong>
          {coverage?.districts_with_classified_rows ?? (ranked.length || "—")} of {coverage?.districts_in_state ?? 30}
        </strong>
      </p>
      {loading ? <p className="text-sm text-[var(--muted)]">Loading district ranks…</p> : null}
      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">{error}</p>
          <p className="mt-1">
            Run <Link href="/authority/data" className="font-semibold underline">Admin Control → Update safety information</Link>, or open{" "}
            <Link href="/authority/intelligence" className="font-semibold underline">Analytics</Link>.
          </p>
        </div>
      ) : null}
      {!loading && !error && ranked.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white p-6 text-sm text-[var(--muted)]">
          <p className="font-semibold text-[var(--navy)]">No district hotspot rows yet</p>
          <p className="mt-1">
            Missing analysis does not mean districts are safe. Refresh analysis after verifying reports, or check{" "}
            <Link href="/authority/intelligence" className="font-semibold text-indigo-600">
              Analytics
            </Link>
            .
          </p>
        </div>
      ) : null}
      {ranked.map(([name, stats]) => (
        <article key={name} className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm shadow-sm">
          <strong className="text-[var(--navy)]">{name}</strong>
          <p className="mt-1 text-[var(--muted)]">
            {stats.count} hotspots · {stats.reports} reports in those areas
          </p>
        </article>
      ))}
    </div>
  );
}

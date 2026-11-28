"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertsBoard } from "@/components/suraksha/Workspaces";
import { EmptyState } from "@/components/suraksha/design/EmptyState";
import { loadAnalysisAlerts, type AnalysisAlert } from "@/lib/analysis";
import { riskLevelColor } from "@/lib/colors";
import { cn } from "@/lib/utils";

const DISCLAIMER =
  "Call 112. SurakshaSetu records in-app reports and Risk Alerts. It does not dispatch police, send SMS, or replace emergency services.";

export function AuthorityAlertsPage({ role }: { role: "supervisor" | "reviewer" | "admin" }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const viewParam = searchParams.get("view");
  const tab: "risk" | "sos" = viewParam === "sos" ? "sos" : "risk";
  const [riskAlerts, setRiskAlerts] = useState<AnalysisAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [summaryUpdated, setSummaryUpdated] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadAnalysisAlerts(),
      fetch("/api/suraksha/analysis/summary", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([rows, summary]) => {
        if (!alive) return;
        setRiskAlerts(rows);
        setSummaryUpdated(summary?.generated_at || null);
      })
      .catch(() => {
        if (alive) setRiskAlerts([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  function setTab(next: "risk" | "sos") {
    router.replace(`/authority/alerts?view=${next}`);
  }

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{DISCLAIMER}</p>

      <div className="inline-flex rounded-xl border border-[var(--border)] bg-white p-1">
        <TabButton active={tab === "risk"} onClick={() => setTab("risk")} label="Risk Alerts" />
        <TabButton active={tab === "sos"} onClick={() => setTab("sos")} label="Emergency reports" />
      </div>

      {tab === "risk" ? (
        <div className="space-y-3">
          <p className="text-sm text-[var(--muted)]">
            Risk Alerts show areas with concentrated verified reports. They are not individual emergency calls.
            {summaryUpdated ? ` Safety information last updated: ${summaryUpdated}.` : ""}
          </p>
          {loading ? <p className="text-sm text-[var(--muted)]">Loading risk alerts…</p> : null}
          {!loading && riskAlerts.length === 0 ? (
            <div className="space-y-3">
              <EmptyState
                title="No risk alerts available"
                body="No alerts are ready right now. That does not mean every area is safe."
              />
              <p className="text-sm text-[var(--muted)]">
                Refresh analysis from the{" "}
                <Link href="/authority" className="font-semibold text-indigo-600">
                  Dashboard
                </Link>{" "}
                or{" "}
                <Link href="/authority/data" className="font-semibold text-indigo-600">
                  Admin Control
                </Link>
                , then check{" "}
                <Link href="/authority/intelligence" className="font-semibold text-indigo-600">
                  Analytics
                </Link>
                .
              </p>
            </div>
          ) : null}
          {riskAlerts.map((alert) => (
            <article key={alert.alert_id} className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{alert.alert_id}</p>
                  <h3 className="mt-1 text-lg font-bold text-[var(--navy)]">{alert.area || "Unnamed area"}</h3>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-white"
                  style={{ backgroundColor: riskLevelColor(alert.risk_level) }}
                >
                  {alert.risk_level} concern
                </span>
              </div>
              <p className="mt-2 text-sm text-[var(--muted)]">{alert.reason}</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Verified reports</dt>
                  <dd className="font-semibold text-[var(--navy)]">{alert.report_count}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Last activity seen</dt>
                  <dd>{alert.last_seen || "Not available"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Suggested attention</dt>
                  <dd>{alert.patrol_hint || "Review the area on the Safety Map and consider nearby patrol awareness."}</dd>
                </div>
              </dl>
              <Link
                href="/authority/map"
                className="mt-3 inline-flex text-sm font-semibold text-indigo-600 hover:underline"
              >
                View on Safety Map →
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <div className="-mx-4 sm:-mx-6">
          <AlertsBoard role={role} />
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg px-4 py-2 text-sm font-semibold transition",
        active ? "bg-indigo-600 text-white" : "text-[var(--muted)] hover:text-[var(--navy)]",
      )}
    >
      {label}
    </button>
  );
}

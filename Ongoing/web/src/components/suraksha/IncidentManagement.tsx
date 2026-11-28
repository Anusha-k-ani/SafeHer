"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatLocation } from "@/lib/suraksha/domain";
import { EmptyState } from "@/components/suraksha/design/EmptyState";
import { ReportMessages } from "@/components/suraksha/ReportMessages";
import { label, Pill, toneFor } from "@/components/suraksha/ui";
import { cn } from "@/lib/utils";
import { useOpsRealtime } from "@/hooks/useOpsRealtime";

type Role = "supervisor" | "reviewer" | "admin" | "patrol" | "municipal";

type ReviewEvent = { at: string; by: string; status: string; note: string };

type Report = {
  id: string;
  category: string;
  status: "submitted" | "under_review" | "verified" | "flagged";
  when: string;
  occurred_at: string;
  created_at?: string;
  description?: string;
  flag_reason?: string | null;
  review_history?: ReviewEvent[];
  location: {
    district: string | null;
    note: string;
    street_name?: string | null;
    locality?: string | null;
    display_name?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
};

type StatusTab = "submitted" | "under_review" | "verified" | "flagged" | "all";

const TABS: { id: StatusTab; label: string }[] = [
  { id: "submitted", label: "New Reports" },
  { id: "under_review", label: "Under Review" },
  { id: "verified", label: "Verified" },
  { id: "flagged", label: "Flagged" },
  { id: "all", label: "All" },
];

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

function shortDescription(text?: string) {
  const value = (text || "").trim();
  if (!value) return "No description provided";
  return value.length > 90 ? `${value.slice(0, 90)}…` : value;
}

function hasCoords(report: Report) {
  return report.location.latitude != null && report.location.longitude != null
    && Number.isFinite(report.location.latitude) && Number.isFinite(report.location.longitude);
}

export function IncidentManagement({ role }: { role: Role }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [tab, setTab] = useState<StatusTab>("submitted");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const canReview = role === "supervisor" || role === "reviewer" || role === "admin";

  async function load(keepSelection = true) {
    const pack = await api("/api/suraksha/reports");
    const rows = (pack.reports || []) as Report[];
    setReports(rows);
    if (keepSelection && selectedId && !rows.some((r) => r.id === selectedId)) {
      setSelectedId(null);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads incident list asynchronously.
    load(false)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  useOpsRealtime(["incidents", "notices"], () => {
    load(true).catch(() => undefined);
  }, 8_000);

  const categories = useMemo(() => [...new Set(reports.map((r) => r.category))].sort(), [reports]);
  const counts = useMemo(() => {
    const base = { submitted: 0, under_review: 0, verified: 0, flagged: 0, all: reports.length };
    for (const report of reports) base[report.status] += 1;
    return base;
  }, [reports]);

  const visible = useMemo(() => {
    return reports
      .filter((report) => {
        if (tab !== "all" && report.status !== tab) return false;
        if (category && report.category !== category) return false;
        const hay = `${report.id} ${report.category} ${report.description || ""} ${formatLocation(report.location)}`.toLowerCase();
        if (query && !hay.includes(query.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => (b.occurred_at || b.created_at || "").localeCompare(a.occurred_at || a.created_at || ""));
  }, [reports, tab, category, query]);

  const selected = reports.find((r) => r.id === selectedId) || null;

  async function runAction(next: Report["status"], reason?: string) {
    if (!selected || busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const pack = await api("/api/suraksha/reports", "PATCH", { id: selected.id, status: next, reason });
      setSuccess(`Status updated to ${label(pack.report.status)}.`);
      await load(true);
      setSelectedId(pack.report.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update this report.");
    } finally {
      setBusy(false);
    }
  }

  function startReview() {
    if (!window.confirm("Start Review?\n\nThis marks the report as Under Review so other officers know it is being handled.")) return;
    void runAction("under_review");
  }

  function verifyReport() {
    if (!window.confirm("Verify Report?\n\nVerified reports may be included in safety hotspot analysis after the next safety information update. Only verify reports that meet your review standards.")) return;
    void runAction("verified");
  }

  function flagReport() {
    const reason = window.prompt("Why are you flagging this report? (required)\n\nUse this for invalid, incomplete, or duplicate reports.");
    if (!reason || reason.trim().length < 3) {
      setError("A short reason is required to flag a report.");
      return;
    }
    if (!window.confirm("Flag for Further Review?\n\nThe report will not count as verified for safety analysis until an officer restarts review.")) return;
    void runAction("flagged", reason.trim());
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function bulkAction(next: Report["status"], reason?: string) {
    if (!canReview || busy || selectedIds.length === 0) return;
    if (!window.confirm(`Apply ${label(next)} to ${selectedIds.length} report(s)?`)) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      for (const id of selectedIds) {
        await api("/api/suraksha/reports", "PATCH", { id, status: next, reason });
      }
      setSuccess(`Updated ${selectedIds.length} report(s) to ${label(next)}.`);
      setSelectedIds([]);
      await load(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bulk update failed");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="p-4 text-sm text-[var(--muted)]">Loading reports…</p>;

  return (
    <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,420px)] sm:p-6">
      <section className="space-y-3">
        <p className="text-sm text-[var(--muted)]">
          Open a report to read what happened and where. Then use Start Review, Verify Report, or Flag for Further Review.
        </p>

        <div className="flex flex-wrap gap-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                tab === item.id
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-[var(--border)] bg-white text-[var(--navy)] hover:border-indigo-300",
              )}
            >
              {item.label} ({counts[item.id]})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            className="min-w-[220px] flex-1 rounded-xl border border-[var(--border)] px-3 py-2 text-sm"
            placeholder="Search category, place, or report ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {canReview && selectedIds.length > 0 ? (
          <div className="flex flex-wrap gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm">
            <span className="font-semibold text-indigo-900">{selectedIds.length} selected</span>
            <button type="button" disabled={busy} className="rounded-lg border bg-white px-2 py-1 text-xs font-semibold" onClick={() => void bulkAction("under_review")}>Bulk start review</button>
            <button type="button" disabled={busy} className="rounded-lg border bg-white px-2 py-1 text-xs font-semibold" onClick={() => void bulkAction("verified")}>Bulk verify</button>
            <button
              type="button"
              disabled={busy}
              className="rounded-lg border bg-white px-2 py-1 text-xs font-semibold"
              onClick={() => {
                const reason = window.prompt("Flag reason for selected reports?");
                if (!reason || reason.trim().length < 3) return;
                void bulkAction("flagged", reason.trim());
              }}
            >
              Bulk flag
            </button>
            <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-800" onClick={() => setSelectedIds([])}>Clear</button>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            {error}{" "}
            <button type="button" className="font-semibold underline" onClick={() => { setError(""); void load(); }}>
              Retry
            </button>
          </div>
        ) : null}
        {success ? <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{success}</p> : null}

        {!visible.length ? (
          <EmptyState
            title={tab === "submitted" ? "No new reports waiting" : "No reports match these filters"}
            body="Try another status tab, clear search, or wait for new citizen submissions."
          />
        ) : null}

        <ul className="space-y-2">
          {visible.map((report) => {
            const active = report.id === selectedId;
            return (
              <li key={report.id} className="flex items-start gap-2">
                {canReview ? (
                  <input
                    type="checkbox"
                    className="mt-5"
                    checked={selectedIds.includes(report.id)}
                    onChange={() => toggleSelect(report.id)}
                    aria-label={`Select ${report.id}`}
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => { setSelectedId(report.id); setSuccess(""); setError(""); }}
                  className={cn(
                    "min-w-0 flex-1 rounded-2xl border bg-white p-4 text-left shadow-sm transition",
                    active ? "border-indigo-400 ring-2 ring-indigo-100" : "border-[var(--border)] hover:border-indigo-200",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--navy)]">{report.category}</p>
                      <p className="mt-1 text-sm text-[var(--muted)]">{shortDescription(report.description)}</p>
                    </div>
                    <Pill tone={toneFor(report.status)}>{label(report.status)}</Pill>
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">{formatLocation(report.location)}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {report.occurred_at
                      ? new Date(report.occurred_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                      : "Time not provided"}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
        {!selected ? (
          <EmptyState title="Select a report" body="Choose a report from the list to see details and available actions." />
        ) : (
          <div className="space-y-5 text-sm">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[var(--navy)]">Report information</h2>
              <dl className="grid gap-2">
                <Detail label="Report ID" value={selected.id} />
                <Detail label="Category" value={selected.category} />
                <Detail
                  label="Submission date and time"
                  value={
                    selected.created_at
                      ? new Date(selected.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                      : selected.occurred_at
                        ? new Date(selected.occurred_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                        : "Not available"
                  }
                />
                <Detail label="Current status" value={<Pill tone={toneFor(selected.status)}>{label(selected.status)}</Pill>} />
              </dl>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--navy)]">What happened?</h2>
              <p className="whitespace-pre-wrap rounded-xl bg-[var(--background)] p-3 text-[var(--navy)]">
                {(selected.description || "").trim() || "The citizen did not provide a description."}
              </p>
              <p className="text-xs text-[var(--muted)]">
                Timing: {selected.when === "now" ? "Reported as happening now" : "Reported as a past incident"}
                {selected.occurred_at
                  ? ` · ${new Date(selected.occurred_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
                  : ""}
              </p>
              <p className="text-xs text-[var(--muted)]">Photographs are not supported for this report type yet.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--navy)]">Where did it happen?</h2>
              <p>{formatLocation(selected.location)}</p>
              {hasCoords(selected) ? (
                <>
                  <iframe
                    title="Report location preview"
                    className="h-44 w-full rounded-xl border border-[var(--border)]"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${selected.location.longitude! - 0.01}%2C${selected.location.latitude! - 0.01}%2C${selected.location.longitude! + 0.01}%2C${selected.location.latitude! + 0.01}&layer=mapnik&marker=${selected.location.latitude}%2C${selected.location.longitude}`}
                  />
                  <div className="flex flex-wrap gap-3">
                    <a
                      className="text-xs font-semibold text-teal-700"
                      href={`https://www.openstreetmap.org/?mlat=${selected.location.latitude}&mlon=${selected.location.longitude}#map=16/${selected.location.latitude}/${selected.location.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open map preview →
                    </a>
                    <Link href="/authority/map" className="text-xs font-semibold text-indigo-600">
                      Open Safety Map →
                    </Link>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[var(--muted)]">
                  No precise coordinates were provided. Location note: {selected.location.note || "Unavailable."}
                </p>
              )}
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--navy)]">Review information</h2>
              <Detail label="Current status" value={label(selected.status)} />
              {selected.flag_reason ? <Detail label="Flag reason" value={selected.flag_reason} /> : null}
              <p className="text-xs text-[var(--muted)]">Assign Officer is not available for ordinary incident reports.</p>
              <ul className="space-y-2">
                {(selected.review_history || []).length === 0 ? (
                  <li className="text-xs text-[var(--muted)]">No review actions recorded yet.</li>
                ) : (
                  (selected.review_history || []).map((event, index) => (
                    <li key={`${event.at}-${index}`} className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs">
                      <strong>{label(event.status)}</strong>
                      <span className="text-[var(--muted)]"> · {new Date(event.at).toLocaleString("en-IN")}</span>
                      <p className="mt-1 text-[var(--muted)]">{event.note}</p>
                    </li>
                  ))
                )}
              </ul>
            </section>

            {canReview ? (
              <section className="space-y-2">
                <h2 className="text-base font-bold text-[var(--navy)]">Available actions</h2>
                <div className="space-y-2">
                  {(selected.status === "submitted" || selected.status === "flagged") && (
                    <ActionButton
                      disabled={busy}
                      title="Start Review"
                      explanation="Marks this report as Under Review."
                      onClick={startReview}
                    />
                  )}
                  {selected.status === "under_review" && (
                    <ActionButton
                      disabled={busy}
                      title="Verify Report"
                      explanation="Accepts the report. Verified reports may support safety analysis."
                      onClick={verifyReport}
                    />
                  )}
                  {(selected.status === "submitted" || selected.status === "under_review") && (
                    <ActionButton
                      disabled={busy}
                      title="Flag for Further Review"
                      explanation="Use for invalid, incomplete, or duplicate reports. A reason is required."
                      onClick={flagReport}
                    />
                  )}
                  {selected.status === "verified" ? (
                    <p className="text-xs text-[var(--muted)]">This report is already verified. No further review actions are available.</p>
                  ) : null}
                </div>
              </section>
            ) : (
              <p className="text-xs text-[var(--muted)]">Your role can view reports but cannot change their status.</p>
            )}

            <section>
              <h2 className="text-base font-bold text-[var(--navy)]">Messages</h2>
              <ReportMessages reportId={selected.id} />
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}

function Detail({ label: title, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{title}</dt>
      <dd className="mt-0.5 text-[var(--navy)]">{value}</dd>
    </div>
  );
}

function ActionButton({
  title,
  explanation,
  onClick,
  disabled,
}: {
  title: string;
  explanation: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-3 text-left disabled:opacity-50"
    >
      <span className="block text-sm font-semibold text-[var(--navy)]">{title}</span>
      <span className="mt-1 block text-xs text-[var(--muted)]">{explanation}</span>
    </button>
  );
}

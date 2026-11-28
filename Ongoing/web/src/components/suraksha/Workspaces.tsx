"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ClipboardList, Lightbulb, Siren, Users } from "lucide-react";
import { label, Pill, toneFor } from "./ui";
import { formatLocation, nextLightStatuses, sosPublicLabel, type LightStatus } from "@/lib/suraksha/domain";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { MetricCard } from "@/components/suraksha/design/MetricCard";
import { EmptyState } from "@/components/suraksha/design/EmptyState";

type Role = "supervisor" | "reviewer" | "admin" | "patrol" | "municipal";

async function api(path: string, method = "GET", body?: unknown) {
  const res = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function RoleNav({ role }: { role: Role }) {
  const links = [
    role !== "patrol" && role !== "municipal" ? ["/authority", "Overview", "layout"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/incidents", "Incident Management", "clipboard"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/alerts", "SOS Alerts", "radio"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/map", "Hotspot Intelligence", "radar"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/intelligence", "Temporal Analysis", "chart"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/districts", "District Analysis", "map"] : null,
    role === "supervisor" || role === "admin" ? ["/authority/patrol", "Patrol Management", "route"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/coverage", "Environmental Concerns", "leaf"] : null,
    role !== "patrol" ? ["/authority/lights", "Infrastructure", "light"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/exports", "Reports and Exports", "download"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/quality", "Data Quality", "database"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/audit", "Audit Logs", "history"] : null,
    role !== "patrol" && role !== "municipal" ? ["/authority/settings", "Settings", "settings"] : null,
    role === "municipal" || role === "admin" ? ["/municipal", "Municipal work", "light"] : null,
    role === "patrol" || role === "supervisor" || role === "admin" ? ["/patrol", "My tasks", "route"] : null,
  ].filter(Boolean) as [string, string, string][];
  return (
    <nav className="flex flex-wrap items-center gap-1 border-b border-white/10 bg-[#0B1D33] px-4 py-3 text-sm text-white">
      {links.map(([href, text]) => (
        <Link key={href} href={href} className="rounded-lg px-3 py-2 hover:bg-white/10">{text}</Link>
      ))}
      <div className="ml-auto">
        <AccountMenu />
      </div>
    </nav>
  );
}

type RefreshInfo = {
  state?: "idle" | "requested" | "running" | "completed" | "failed";
  last_success_at?: string | null;
  generated_at?: string | null;
  error?: string | null;
};

type PriorityReport = {
  id: string;
  category: string;
  status: string;
  occurred_at: string;
  location: { district: string | null; note: string; street_name?: string | null; locality?: string | null; display_name?: string | null };
};
type PrioritySos = {
  id: string;
  status: string;
  created_at?: string;
  user_message: string;
  location: { district: string | null; note: string; street_name?: string | null; locality?: string | null; display_name?: string | null };
};

export function Overview() {
  const [data, setData] = useState<Record<string, number | boolean> | null>(null);
  const [analysis, setAnalysis] = useState<{ stats?: { synthetic?: number; live?: number }; hotspot_count?: number; generated_at?: string; honesty?: { reports?: string } } | null>(null);
  const [refresh, setRefresh] = useState<RefreshInfo>({});
  const [waitingReports, setWaitingReports] = useState<PriorityReport[]>([]);
  const [openSos, setOpenSos] = useState<PrioritySos[]>([]);
  const [error, setError] = useState("");
  const busy = refresh.state === "requested" || refresh.state === "running";
  async function loadAnalysis() {
    const [summaryRes, refreshRes] = await Promise.all([
      fetch("/api/suraksha/analysis/summary", { cache: "no-store" }),
      fetch("/api/suraksha/analysis/refresh", { cache: "no-store" }),
    ]);
    if (summaryRes.ok) setAnalysis(await summaryRes.json());
    if (refreshRes.ok) {
      const pack = await refreshRes.json();
      setRefresh(pack.refresh || {});
    }
  }
  async function loadPriority() {
    const [inbox, reportsPack, sosPack] = await Promise.all([
      api("/api/suraksha/inbox"),
      api("/api/suraksha/reports"),
      api("/api/suraksha/sos"),
    ]);
    setData(inbox.overview);
    const reports = (reportsPack.reports || []) as PriorityReport[];
    const alerts = (sosPack.alerts || []) as PrioritySos[];
    setWaitingReports(
      reports
        .filter((r) => r.status === "submitted" || r.status === "under_review")
        .sort((a, b) => (b.occurred_at || "").localeCompare(a.occurred_at || ""))
        .slice(0, 5),
    );
    setOpenSos(
      alerts
        .filter((s) => !["resolved", "cancelled"].includes(s.status))
        .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
        .slice(0, 5),
    );
  }
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads overview counts and priority queues asynchronously.
    loadPriority().catch((e) => setError(e.message));
    loadAnalysis().catch(() => setAnalysis(null));
  }, []);
  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => loadAnalysis().catch(() => undefined), 2000);
    return () => window.clearInterval(id);
  }, [busy]);
  if (error) return <p className="p-4 text-sm text-red-600">{error}</p>;
  if (!data) return <p className="p-4 text-sm text-[var(--muted)]">Loading today’s overview…</p>;
  const live = analysis?.stats?.live ?? 0;
  const demo = analysis?.stats?.synthetic ?? 0;
  const lastOk = refresh.last_success_at || analysis?.generated_at;
  const urgentCount = Number(data.unacknowledged_sos ?? 0) + Number(data.reports_waiting ?? 0);
  return (
    <div className="space-y-5 p-4 sm:p-6">
      <p className="text-sm text-[var(--muted)]">
        Figures come from reports and emergency alerts recorded in SurakshaSetu. This app does not replace calling 112.
      </p>

      <section className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--navy)]">Needs attention</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {urgentCount > 0
                ? `${urgentCount} item${urgentCount === 1 ? "" : "s"} waiting for an officer action.`
                : "Nothing urgent is waiting right now. Check the map and Risk Alerts for ongoing awareness."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/authority/alerts?view=sos" className="rounded-xl bg-rose-700 px-3 py-2 text-xs font-semibold text-white">
              Open emergencies
            </Link>
            <Link href="/authority/incidents" className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--navy)]">
              Review reports
            </Link>
          </div>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-white bg-white/90 p-3">
            <h3 className="text-sm font-semibold text-[var(--navy)]">Active emergency reports</h3>
            {openSos.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">No open emergency reports.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {openSos.map((alert) => (
                  <li key={alert.id}>
                    <Link href="/authority/alerts?view=sos" className="block rounded-lg border border-[var(--border)] px-3 py-2 hover:border-rose-300">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm text-[var(--navy)]">{alert.id}</strong>
                        <Pill tone={toneFor(alert.status)}>{sosPublicLabel(alert.status as never)}</Pill>
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)]">{formatLocation(alert.location)}</p>
                      {alert.created_at ? <p className="mt-1 text-xs text-[var(--muted)]">{new Date(alert.created_at).toLocaleString("en-IN")}</p> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-xl border border-white bg-white/90 p-3">
            <h3 className="text-sm font-semibold text-[var(--navy)]">Reports waiting for review</h3>
            {waitingReports.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">No reports are waiting for review.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {waitingReports.map((report) => (
                  <li key={report.id}>
                    <Link href="/authority/incidents" className="block rounded-lg border border-[var(--border)] px-3 py-2 hover:border-indigo-300">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm text-[var(--navy)]">{report.id}</strong>
                        <Pill tone={toneFor(report.status)}>{label(report.status)}</Pill>
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)]">{report.category}</p>
                      <p className="mt-1 text-xs text-[var(--muted)]">{formatLocation(report.location)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <div className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--muted)] shadow-sm">
        Safety data: <strong className="text-[var(--navy)]">{live}</strong> verified reports,{" "}
        <strong className="text-[var(--navy)]">{demo}</strong> labelled sample records,{" "}
        <strong className="text-[var(--navy)]">{analysis?.hotspot_count ?? "—"}</strong> safety hotspots.
        <span className="ml-3">Update status: <strong className="text-[var(--navy)]">{refresh.state || "ready"}</strong></span>
        {lastOk ? <span className="ml-3">Last updated: {lastOk}</span> : null}
        {busy ? <span className="ml-3">Showing the last successful update while new information is prepared.</span> : null}
        {refresh.state === "failed" && refresh.error ? <span className="ml-3 text-red-600">Update failed. Try again shortly.</span> : null}
        <button
          type="button"
          className="ml-3 font-semibold text-teal-700 disabled:opacity-50"
          disabled={busy}
          onClick={() =>
            api("/api/suraksha/analysis/refresh", "POST")
              .then((d) => setRefresh(d.refresh || {}))
              .then(() => loadAnalysis())
              .catch((e) => setError(e.message))
          }
        >
          {busy ? "Updating…" : "Update safety information"}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Active emergency reports" value={Number(data.active_sos ?? 0)} href="/authority/alerts?view=sos" icon={Siren} tone="critical" />
        <MetricCard label="Unacknowledged emergencies" value={Number(data.unacknowledged_sos ?? 0)} href="/authority/alerts?view=sos" icon={AlertTriangle} tone="warning" />
        <MetricCard label="Reports awaiting review" value={Number(data.reports_waiting ?? 0)} href="/authority/incidents" icon={ClipboardList} tone="indigo" />
        <MetricCard label="Current safety hotspots" value={analysis?.hotspot_count ?? "—"} href="/authority/map" icon={AlertTriangle} tone="indigo" />
        <MetricCard label="Patrol units available" value={Number(data.units_available ?? 0)} href="/authority/patrol" icon={Users} />
        <MetricCard label="Patrol units assigned" value={Number(data.units_assigned ?? 0)} href="/authority/patrol" icon={Users} />
        <MetricCard label="Open streetlight reports" value={Number(data.open_lights ?? 0)} href="/authority/lights" icon={Lightbulb} tone="warning" />
        <MetricCard label="Waiting for municipality" value={Number(data.lights_waiting_civic ?? 0)} href="/municipal" icon={Lightbulb} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/authority/map" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500">
          Open Safety Map
        </Link>
        <Link href="/authority/alerts?view=risk" className="rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--background)]">
          View Risk Alerts
        </Link>
        <Link href="/authority/intelligence" className="rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--background)]">
          View analytics
        </Link>
      </div>
    </div>
  );
}

export function AlertsBoard({ role }: { role: Role }) {
  const [alerts, setAlerts] = useState<{ id: string; status: string; user_message: string; created_at?: string; suggested_unit_id: string | null; location: { district: string | null; note: string; latitude?: number | null; longitude?: number | null; display_name?: string | null; street_name?: string | null; locality?: string | null } }[]>([]);
  const [units, setUnits] = useState<{ id: string; name: string; availability: string }[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  async function load() {
    const [sos, tasks] = await Promise.all([api("/api/suraksha/sos"), api("/api/suraksha/tasks")]);
    setAlerts(sos.alerts);
    setUnits(tasks.units);
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads alerts and units asynchronously.
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);
  const visible = alerts.filter((alert) => !statusFilter || sosPublicLabel(alert.status as never) === statusFilter);
  function confirmAction(message: string, run: () => void) {
    if (window.confirm(message)) run();
  }
  return (
    <div className="space-y-3 p-4 sm:p-6">
      <h2 className="text-lg font-bold text-[var(--navy)]">Emergency reports</h2>
      <p className="text-sm text-[var(--muted)]">
        These are in-app emergency reports from citizens. Assigning a unit records the task here — it does not radio a patrol vehicle or call 112.
      </p>
      <select className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
        <option value="">All statuses</option>
        <option>New</option>
        <option>Acknowledged</option>
        <option>Resolved</option>
        <option>Cancelled</option>
      </select>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {visible.map((alert) => {
        const isNew = ["created", "notification_attempted", "notification_failed", "location_unavailable"].includes(alert.status);
        return (
          <article
            key={alert.id}
            className={`rounded-2xl border bg-white p-4 shadow-sm ${isNew ? "border-rose-300 ring-1 ring-rose-100" : "border-[var(--border)]"}`}
          >
            <div className="flex items-center justify-between gap-2">
              <strong>{alert.id}</strong>
              <Pill tone={toneFor(alert.status)}>{sosPublicLabel(alert.status as never)}</Pill>
            </div>
            <p className="mt-2 text-sm">{alert.user_message}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">Location: {formatLocation(alert.location)}</p>
            {alert.location.latitude != null && alert.location.longitude != null && (
              <a className="mt-1 inline-block text-xs font-semibold text-teal-700" href={`https://www.openstreetmap.org/?mlat=${alert.location.latitude}&mlon=${alert.location.longitude}#map=16/${alert.location.latitude}/${alert.location.longitude}`}>View location</a>
            )}
            {alert.created_at ? <p className="mt-1 text-xs text-[var(--muted)]">Submitted: {new Date(alert.created_at).toLocaleString("en-IN")}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {(role === "supervisor" || role === "reviewer" || role === "admin") && (
                <>
                  <button
                    className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold"
                    title="Marks that an officer has seen this emergency report"
                    onClick={() =>
                      confirmAction("Acknowledge this emergency report? This records that an officer has seen it. It does not dispatch police.", () =>
                        api("/api/suraksha/sos", "PATCH", { id: alert.id, status: "acknowledged" }).then(load).catch((e) => setError(e.message)),
                      )
                    }
                  >
                    Acknowledge
                  </button>
                  <button
                    className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-semibold"
                    title="Marks the in-app emergency report as resolved"
                    onClick={() =>
                      confirmAction("Mark this emergency report as resolved? This only updates the in-app record.", () =>
                        api("/api/suraksha/sos", "PATCH", { id: alert.id, status: "resolved" }).then(load).catch((e) => setError(e.message)),
                      )
                    }
                  >
                    Resolve
                  </button>
                </>
              )}
              {(role === "supervisor" || role === "admin") && units.map((unit) => (
                <button
                  key={unit.id}
                  className="rounded-lg bg-[var(--navy)] px-3 py-2 text-xs font-semibold text-white"
                  title="Creates an in-app assignment for this unit"
                  onClick={() =>
                    confirmAction(`Assign ${unit.name}? This creates an in-app task only. It does not radio the unit or call 112.`, () =>
                      api("/api/suraksha/sos", "PATCH", { id: alert.id, action: "assign", unit_id: unit.id }).then(load).catch((e) => setError(e.message)),
                    )
                  }
                >
                  Assign {unit.name} ({unit.availability})
                </button>
              ))}
            </div>
          </article>
        );
      })}
      {visible.length === 0 ? <EmptyState title="No emergency reports match this filter" body="That does not mean the area is safe. Call 112 for real emergencies." /> : null}
    </div>
  );
}

export { IncidentManagement as IncidentsBoard } from "@/components/suraksha/IncidentManagement";

type Hotspot = {
  hotspot_id: string;
  district?: string;
  area?: string;
  risk_level: string;
  report_count: number;
  harassment_count: number;
  peak_time_of_day: string;
  time_of_day?: Record<string, number>;
  incident_types?: Record<string, number>;
  last_seen?: string;
  first_seen?: string;
  source_note?: string;
  evolution_class?: string;
  evolution_explanation?: string;
  evidence_category?: string;
  explanation?: string;
  incident_concern?: string;
  environmental_concern?: string | null;
  district_match?: string;
  nearest_street?: { street_id?: string; street_name?: string; safety_level?: string; lit?: string | null; factor_cctv?: number };
};

export function HotspotBoard() {
  const [rows, setRows] = useState<Hotspot[]>([]);
  const [district, setDistrict] = useState("");
  const [risk, setRisk] = useState("");
  const [evolution, setEvolution] = useState("");
  const [evidence, setEvidence] = useState("");
  const [tod, setTod] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<Hotspot | null>(null);
  useEffect(() => {
    fetch("/api/suraksha/analysis/hotspots", { cache: "no-store" }).then((r) => r.json()).then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => setRows([]));
  }, []);
  const districts = useMemo(() => [...new Set(rows.map((r) => r.district || r.area || ""))].filter(Boolean).sort(), [rows]);
  const filtered = rows.filter((r) => {
    if (district && (r.district || r.area) !== district) return false;
    if (risk && r.risk_level !== risk) return false;
    if (evolution && r.evolution_class !== evolution) return false;
    if (evidence && r.evidence_category !== evidence) return false;
    if (tod && !(r.time_of_day || {})[tod]) return false;
    if (from && (r.last_seen || "") < from) return false;
    if (to && (r.first_seen || "") > to) return false;
    return true;
  });
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <div>
        <p className="text-sm text-[var(--muted)]">
          Areas built from verified reports. For the interactive map, open{" "}
          <Link href="/authority/map" className="font-semibold text-indigo-600 hover:underline">Safety Map</Link>.
          Unverified reports are not included. An area with no reports is not marked safe.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <select className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">All districts</option>
            {districts.map((d) => <option key={d}>{d}</option>)}
          </select>
          <select className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={risk} onChange={(e) => setRisk(e.target.value)}>
            <option value="">Concern level</option>
            <option>High</option><option>Medium</option><option>Low</option>
          </select>
          <select className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={evolution} onChange={(e) => setEvolution(e.target.value)}>
            <option value="">All change patterns</option>
            <option value="emerging">Emerging</option>
            <option value="persistent">Persistent</option>
            <option value="recurring">Recurring</option>
            <option value="declining_observed">Declining observed</option>
            <option value="observed">Observed</option>
          </select>
          <select className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={evidence} onChange={(e) => setEvidence(e.target.value)}>
            <option value="">All sources</option>
            <option value="synthetic">Sample data</option>
            <option value="operational">Verified reports</option>
            <option value="mixed">Mixed sources</option>
          </select>
          <select className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={tod} onChange={(e) => setTod(e.target.value)}>
            <option value="">Any time of day</option>
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="evening">Evening</option>
            <option value="night">Night</option>
          </select>
          <input type="date" className="rounded-xl border border-[var(--border)] bg-white px-2 py-2 text-sm" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" className="rounded-xl border border-[var(--border)] bg-white px-2 py-2 text-sm" value={to} onChange={(e) => setTo(e.target.value)} />
          <button type="button" className="rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm font-semibold" onClick={() => { setDistrict(""); setRisk(""); setEvolution(""); setEvidence(""); setTod(""); setFrom(""); setTo(""); setSelected(null); }}>Reset filters</button>
        </div>
        {filtered.length === 0 ? (
          <div className="mt-3">
            <EmptyState title="No safety hotspots match these filters" body="That does not mean those places are safe." />
          </div>
        ) : null}
        <iframe title="Published safety hotspot map" src="/data/analysis/maps/hotspots.html" className="mt-3 h-[480px] w-full rounded-2xl border border-[var(--border)] bg-white" />
        <ul className="mt-3 max-h-64 space-y-2 overflow-auto">
          {filtered.map((row) => (
            <li key={row.hotspot_id}>
              <button className="w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-left text-sm hover:border-indigo-300" onClick={() => setSelected(row)}>
                {row.district || row.area}  |  {row.risk_level}  |  {row.report_count} reports
              </button>
            </li>
          ))}
        </ul>
      </div>
      <aside className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm shadow-sm">
        {!selected ? <p className="text-[var(--muted)]">Select an area to see details. Counts show reported activity there — not a forecast, and not a claim that other streets are safe.</p> : null}
        {selected && (
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-[var(--navy)]">{selected.district || selected.area || selected.hotspot_id}</h2>
            <Pill tone={selected.risk_level === "High" ? "red" : selected.risk_level === "Medium" ? "amber" : "blue"}>{selected.risk_level} concern</Pill>
            <p>{selected.explanation || `${selected.report_count} verified reports in this area.`}</p>
            <p>Change pattern: {label(selected.evolution_class || "observed")} — {selected.evolution_explanation || "No recent change label."}</p>
            <p>Report concern: {selected.incident_concern || selected.risk_level}. Street environment concern: {selected.environmental_concern || "Not attached"}.</p>
            <p>Source: {selected.evidence_category === "synthetic" ? "Sample data" : selected.evidence_category === "operational" ? "Verified reports" : selected.evidence_category === "mixed" ? "Mixed sources" : "Not labelled"}.</p>
            <p>{selected.report_count} reports, {selected.harassment_count} tagged harassment. Peak time: {selected.peak_time_of_day || "Not available"}.</p>
            <p>Times of day: {Object.entries(selected.time_of_day || {}).map(([k, v]) => `${label(k)} ${v}`).join(", ") || "Not available"}</p>
            <p>Incident types: {Object.entries(selected.incident_types || {}).map(([k, v]) => `${k} ${v}`).join(", ") || "Not available"}</p>
            <p>Nearest street: {selected.nearest_street?.street_name || "Not verified"}</p>
            <p>Lighting note: {selected.nearest_street?.lit || "Not available"}</p>
            <p className="text-xs text-[var(--muted)]">A missing streetlight or camera record is not proof that none exist nearby.</p>
            {selected.source_note ? <p className="text-xs text-[var(--muted)]">{selected.source_note}</p> : null}
          </div>
        )}
      </aside>
    </div>
  );
}

export function PatrolCommand({ role }: { role: Role }) {
  const [tasks, setTasks] = useState<{ id: string; type: string; status: string; instruction: string; history: { status: string; note: string }[] }[]>([]);
  const [units, setUnits] = useState<{ id: string; name: string; availability: string; location_note: string; district: string }[]>([]);
  const [type, setType] = useState("Patrol a specified road segment");
  const [error, setError] = useState("");
  async function load() {
    const data = await api("/api/suraksha/tasks");
    setTasks(data.tasks);
    setUnits(data.units);
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads patrol units asynchronously.
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);
  return (
    <div className="space-y-3 p-4">
      <h1 className="text-2xl font-bold text-[#17324D]">Patrol management</h1>
      <p className="text-sm text-[#64748B]">Assign tasks to available units. Live vehicle GPS is not available in this workspace.</p>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      {units.map((unit) => (
        <article key={unit.id} className="rounded-xl border bg-white p-4 text-sm">
          <strong>{unit.name}</strong>  |  {unit.district}  |  {unit.availability}
          <p className="text-[#64748B]">{unit.location_note}</p>
          {(role === "supervisor" || role === "admin") && (
            <button className="mt-2 rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white" onClick={() => api("/api/suraksha/tasks", "POST", { type, unit_id: unit.id, instruction: "Demonstration task. Do not treat this as a live order.", district: unit.district }).then(load).catch((e) => setError(e.message))}>
              Assign: {type}
            </button>
          )}
        </article>
      ))}
      {(role === "supervisor" || role === "admin") && (
        <select className="rounded-lg border bg-white px-2 py-2 text-sm" value={type} onChange={(e) => setType(e.target.value)}>
          {["Respond to SOS", "Attend a current incident", "Patrol a specified road segment", "Conduct a hotspot patrol", "Inspect an identified unsafe location"].map((item) => <option key={item}>{item}</option>)}
        </select>
      )}
      {tasks.map((task) => (
        <article key={task.id} className="rounded-xl border bg-white p-4 text-sm">
          <div className="flex justify-between"><strong>{task.id}</strong><Pill tone={toneFor(task.status)}>{label(task.status)}</Pill></div>
          <p className="mt-1">{task.type}</p>
          <p className="text-[#64748B]">{task.instruction}</p>
          <p className="mt-1 text-xs">History: {task.history.map((h) => h.status).join(" ? ")}</p>
        </article>
      ))}
    </div>
  );
}

export function PatrolMobile() {
  const [tasks, setTasks] = useState<{ id: string; type: string; status: string; instruction: string; latitude: number | null; longitude: number | null }[]>([]);
  const [error, setError] = useState("");
  async function load() { setTasks((await api("/api/suraksha/tasks")).tasks); }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads tasks asynchronously.
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);
  async function go(id: string, status: string) {
    try { await api("/api/suraksha/tasks", "PATCH", { id, status, note: "Updated from the patrol screen" }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  }
  return (
    <div className="mx-auto max-w-lg space-y-3 p-4">
      <h1 className="text-2xl font-bold text-[#17324D]">My tasks</h1>
      <p className="text-sm text-[#64748B]">Update task status when it is safe to do so. These records stay inside SurakshaSetu.</p>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      {tasks.map((task) => (
        <article key={task.id} className="rounded-2xl border bg-white p-4">
          <div className="flex justify-between"><strong>{task.type}</strong><Pill tone={toneFor(task.status)}>{label(task.status)}</Pill></div>
          <p className="mt-2 text-sm">{task.instruction}</p>
          {task.latitude != null && <a className="mt-2 inline-block text-sm font-semibold text-[#0F766E]" href={`https://www.openstreetmap.org/?mlat=${task.latitude}&mlon=${task.longitude}#map=16/${task.latitude}/${task.longitude}`}>Open directions</a>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button className="h-12 rounded-xl bg-[#1D4ED8] text-sm font-semibold text-white" onClick={() => go(task.id, "acknowledged")}>Acknowledge</button>
            <button className="h-12 rounded-xl bg-[#1D4ED8] text-sm font-semibold text-white" onClick={() => go(task.id, "responding")}>Responding</button>
            <button className="h-12 rounded-xl bg-[#1D4ED8] text-sm font-semibold text-white" onClick={() => go(task.id, "arrived")}>Arrived</button>
            <button className="h-12 rounded-xl bg-[#15803D] text-sm font-semibold text-white" onClick={() => go(task.id, "completed")}>Completed</button>
            <button className="h-12 rounded-xl border text-sm font-semibold" onClick={() => go(task.id, "unavailable")}>Unavailable</button>
          </div>
        </article>
      ))}
      {tasks.length === 0 && <p className="text-sm text-[#64748B]">No tasks assigned to this patrol account.</p>}
    </div>
  );
}

const LIGHT_ACTION: Record<string, string> = {
  under_review: "Mark under review",
  forwarded: "Forward to municipality",
  accepted: "Accept",
  rejected: "Reject",
  work_assigned: "Assign work",
  repair_in_progress: "Start repair",
  repair_completed: "Mark repair completed",
  awaiting_verification: "Send for verification",
  verified_closed: "Verify and close",
};

const CIVIC_STATUSES = new Set(["accepted", "rejected", "work_assigned", "repair_in_progress", "repair_completed"]);

export function LightsBoard({ role }: { role: Role }) {
  const [lights, setLights] = useState<{ id: string; fault: string; description: string; status: string; created_at: string; location: { district: string | null; note: string }; rejection_reason: string | null }[]>([]);
  const [error, setError] = useState("");
  async function load() { setLights((await api("/api/suraksha/lights")).lights); }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Loads streetlight reports asynchronously.
  useEffect(() => { load().catch((e) => setError(e.message)); }, []);
  async function go(id: string, status: string) {
    try { await api("/api/suraksha/lights", "PATCH", { id, status, reason: status === "rejected" ? "Location was not verified." : undefined }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  }
  async function reportToPolice(id: string) {
    try { await api("/api/suraksha/lights", "PATCH", { id, action: "report_to_police" }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Failed"); }
  }
  const authority = role === "supervisor" || role === "reviewer" || role === "admin";
  const civic = role === "municipal" || role === "admin";
  return (
    <div className="space-y-3 p-4">
      <h1 className="text-2xl font-bold text-[#17324D]">{role === "municipal" ? "Municipal repairs" : "Streetlight reports"}</h1>
      <p className="text-sm text-[#64748B]">{role === "municipal" ? "Update repair progress and notify the authority inbox when work is complete. No live police unit is contacted." : "Move each report to the next status your role can set. This does not file a work order with an external municipality."}</p>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      {lights.map((light) => {
        const next = nextLightStatuses(light.status as LightStatus).filter((status) => authority || (civic && CIVIC_STATUSES.has(status)));
        return (
          <article key={light.id} className="rounded-xl border bg-white p-4 text-sm">
            <div className="flex justify-between gap-3"><strong>{light.id}</strong><Pill tone={toneFor(light.status)}>{label(light.status)}</Pill></div>
            <p className="mt-2 font-semibold text-[#17324D]">{light.fault}</p>
            {light.description && <p className="mt-1">{light.description}</p>}
            <p className="mt-1 text-xs text-[#64748B]">{light.location.district || "District not matched"} | {light.location.note}</p>
            <p className="text-xs text-[#64748B]">{light.created_at ? new Date(light.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}</p>
            {light.rejection_reason && <p className="mt-1">Reason: {light.rejection_reason}</p>}
            {role === "municipal" && !["awaiting_verification", "verified_closed", "rejected"].includes(light.status) && (
              <button className="mt-3 h-12 w-full rounded-xl bg-[#17324D] text-sm font-semibold text-white" onClick={() => reportToPolice(light.id)}>
                Taken care of. Report to police
              </button>
            )}
            {role === "municipal" && light.status === "awaiting_verification" && (
              <p className="mt-3 text-sm text-[#1D4ED8]">Reported to the authority inbox. A live police unit was not contacted.</p>
            )}
            {role !== "municipal" && next.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {next.map((status) => (
                  <button key={status} className={`rounded-lg px-3 py-2 text-xs font-semibold ${status === "verified_closed" ? "bg-[#15803D] text-white" : "border"}`} onClick={() => go(light.id, status)}>
                    {LIGHT_ACTION[status] || label(status)}
                  </button>
                ))}
              </div>
            )}
          </article>
        );
      })}
      {lights.length === 0 && <p className="text-sm text-[#64748B]">No streetlight complaints yet.</p>}
    </div>
  );
}

export function IntelligenceBoard() {
  const [temporal, setTemporal] = useState<{
    timestamp_quality?: { occurred_at?: number; created_at_fallback?: number; missing?: number; note?: string };
    daily?: { date: string; count: number }[];
    weekly?: { week: string; count: number }[];
    monthly?: { month: string; count: number }[];
    hour_of_day?: { hour: number; count: number }[];
    day_of_week?: { day: string; count: number }[];
    date_range_comparison?: { first_half_count?: number; second_half_count?: number; interpretation?: string };
    seasonal?: { supported?: boolean; reason?: string; months_present?: string[] };
    evidence?: Record<string, number>;
  } | null>(null);
  const [methods, setMethods] = useState<{ default?: string; why_grid?: string; grid?: { hotspot_cells?: number }; dbscan?: { clusters?: number }; kde?: { cells_above_threshold?: number }; decision?: string } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      fetch("/api/suraksha/analysis/temporal", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/suraksha/analysis/method_compare", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([t, m]) => {
      setTemporal(t.error ? null : t);
      setMethods(m.error ? null : m);
    }).catch((e) => setError(e.message));
  }, []);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!temporal) return <p className="text-sm text-[var(--muted)]">Loading temporal and method files…</p>;
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-[var(--navy)]">Patterns over time</h2>
      <p className="text-sm text-[var(--muted)]">See how verified reports appear across days and hours. A drop in counts does not mean streets are safer.</p>
      <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
        <h2 className="font-semibold text-[#17324D]">Report timing quality</h2>
        <p className="mt-1 text-[#64748B]">{temporal.timestamp_quality?.note}</p>
        <p className="mt-2">With event time: {temporal.timestamp_quality?.occurred_at ?? 0} · Using received time: {temporal.timestamp_quality?.created_at_fallback ?? 0} · Missing time: {temporal.timestamp_quality?.missing ?? 0}</p>
        <p>Sample records: {temporal.evidence?.synthetic ?? 0} · Verified reports: {temporal.evidence?.operational ?? 0}</p>
      </section>
      <div className="grid gap-3 md:grid-cols-2">
        <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
          <h2 className="font-semibold text-[#17324D]">Daily</h2>
          {(temporal.daily || []).length === 0 ? (
            <p className="mt-2 text-[#64748B]">No dated incident-like rows in this extract.</p>
          ) : (
            <ul className="mt-2 max-h-48 space-y-1 overflow-auto">{(temporal.daily || []).map((r) => <li key={r.date}>{r.date}: {r.count}</li>)}</ul>
          )}
        </section>
        <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
          <h2 className="font-semibold text-[#17324D]">Monthly</h2>
          <ul className="mt-2 space-y-1">{(temporal.monthly || []).map((r) => <li key={r.month}>{r.month}: {r.count}</li>)}</ul>
        </section>
        <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
          <h2 className="font-semibold text-[#17324D]">Weekly</h2>
          <ul className="mt-2 max-h-48 space-y-1 overflow-auto">{(temporal.weekly || []).map((r) => <li key={r.week}>{r.week}: {r.count}</li>)}</ul>
        </section>
        <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
          <h2 className="font-semibold text-[#17324D]">Day of week</h2>
          <ul className="mt-2 space-y-1">{(temporal.day_of_week || []).map((r) => <li key={r.day}>{r.day}: {r.count}</li>)}</ul>
        </section>
        <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
          <h2 className="font-semibold text-[#17324D]">Hour of day (UTC occurrence / fallback)</h2>
          <p className="mt-1 max-h-48 overflow-auto">{(temporal.hour_of_day || []).map((r) => `${r.hour}h ${r.count}`).join(" · ")}</p>
        </section>
      </div>
      <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
        <h2 className="font-semibold text-[#17324D]">Date-range comparison</h2>
        <p className="mt-1">{temporal.date_range_comparison?.first_half_count} then {temporal.date_range_comparison?.second_half_count}. {temporal.date_range_comparison?.interpretation}</p>
        <p className="mt-2 text-[#64748B]">Seasonal: {temporal.seasonal?.supported ? "supported" : "not supported"}. {temporal.seasonal?.reason}</p>
      </section>
      {methods && (
        <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm">
          <h2 className="font-semibold text-[#17324D]">How hotspots are chosen</h2>
          <p className="mt-1 text-[#64748B]">Other clustering methods are checked for comparison only. They are not shown as official risk on the map.</p>
          <p className="mt-1">{methods.why_grid}</p>
          <p className="mt-2">Published hotspots: {methods.grid?.hotspot_cells}. Alternate clusters (not published): {methods.dbscan?.clusters}. Density check (not published): {methods.kde?.cells_above_threshold}.</p>
          <p className="mt-1 font-semibold text-[#17324D]">{methods.decision}</p>
        </section>
      )}
    </div>
  );
}

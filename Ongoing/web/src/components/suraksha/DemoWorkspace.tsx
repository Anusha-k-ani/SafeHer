"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Pill, toneFor } from "./ui";

type DemoRole = "citizen" | "authority";
type DemoReport = { id: string; category: string; area: string; status: string; summary: string };

const INITIAL_CITIZEN_REPORTS: DemoReport[] = [
  { id: "DEMO-104", category: "Streetlight concern", area: "Jayanagar", status: "under_review", summary: "A streetlight near a public walkway needs attention." },
  { id: "DEMO-098", category: "Unsafe feeling", area: "Indiranagar", status: "verified", summary: "A sample report showing how an update appears." },
];

const INITIAL_AUTHORITY_REPORTS: DemoReport[] = [
  { id: "DEMO-217", category: "Harassment", area: "Central Bengaluru", status: "submitted", summary: "Sample incident for reviewing the authority workflow." },
  { id: "DEMO-214", category: "Streetlight concern", area: "South Bengaluru", status: "under_review", summary: "Sample infrastructure report awaiting a review." },
  { id: "DEMO-208", category: "Unsafe feeling", area: "East Bengaluru", status: "verified", summary: "Sample report with a completed review." },
];

function DemoNotice({ role }: { role: DemoRole }) {
  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950">
      <strong>{role === "citizen" ? "Citizen demo" : "Authority demo"} · no account needed</strong>
      <p className="mt-1">Sample actions are simulated in this page and never create or change real reports, alerts, or accounts.</p>
    </div>
  );
}

function DemoStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#D8E0E8] bg-white p-4">
      <p className="text-sm text-[#64748B]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[#0B1D33]">{value}</p>
    </div>
  );
}

export function DemoWorkspace({ role }: { role: DemoRole }) {
  const [reports, setReports] = useState(role === "citizen" ? INITIAL_CITIZEN_REPORTS : INITIAL_AUTHORITY_REPORTS);
  const [category, setCategory] = useState("Unsafe feeling");
  const [summary, setSummary] = useState("");
  const [notice, setNotice] = useState("");
  const [alertSeen, setAlertSeen] = useState(false);

  function addDemoReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = summary.trim();
    if (!text) return;
    setReports((current) => [{
      id: `DEMO-${String(300 + current.length).padStart(3, "0")}`,
      category,
      area: "Sample location",
      status: "submitted",
      summary: text,
    }, ...current]);
    setSummary("");
    setNotice("Sample report added to this demo page only.");
  }

  function markReviewed(id: string) {
    setReports((current) => current.map((report) => report.id === id ? { ...report, status: "under_review" } : report));
  }

  const isCitizen = role === "citizen";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <DemoNotice role={role} />
      <section className="rounded-3xl bg-[#0B1D33] p-6 text-white sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-300">Demo persona · {isCitizen ? "Citizen" : "Authority reviewer"}</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{isCitizen ? "Welcome to the citizen demo" : "Authority response demo"}</h1>
        <p className="mt-3 max-w-3xl text-white/75">
          {isCitizen
            ? "Explore a sample account, add a sample report, and see how an in-app safety alert is presented."
            : "Review fictional incidents and simulate the authority workflow with sample records only."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/map" className="rounded-xl bg-teal-400 px-4 py-2.5 text-sm font-semibold text-[#062017]">Open public safety map</Link>
          <Link href={isCitizen ? "/demo/authority" : "/demo/citizen"} className="rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold">Switch demo role</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DemoStat label={isCitizen ? "Sample reports" : "Reports in this demo"} value={String(reports.length)} />
        <DemoStat label="Awaiting review" value={String(reports.filter((report) => report.status === "submitted").length)} />
        <DemoStat label="Under review" value={String(reports.filter((report) => report.status === "under_review").length)} />
        <DemoStat label="Sample risk alerts" value={alertSeen ? "1" : "0"} />
      </section>

      {isCitizen ? (
        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <form onSubmit={addDemoReport} className="space-y-4 rounded-2xl border border-[#D8E0E8] bg-white p-5">
            <div>
              <h2 className="text-xl font-bold">Try a sample report</h2>
              <p className="mt-1 text-sm text-[#64748B]">This adds a fictional item to the list on this page. It does not send your location or contact an authority.</p>
            </div>
            <label className="block text-sm font-semibold">
              Report type
              <select className="mt-1 w-full rounded-lg border border-[#D8E0E8] px-3 py-2" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option>Unsafe feeling</option>
                <option>Harassment</option>
                <option>Streetlight concern</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Sample description
              <textarea className="mt-1 min-h-24 w-full rounded-lg border border-[#D8E0E8] px-3 py-2 font-normal" maxLength={300} value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="Describe a fictional concern" required />
            </label>
            {notice && <p role="status" className="text-sm text-teal-800">{notice}</p>}
            <button className="rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white" type="submit">Add sample report</button>
          </form>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Demo report history</h2>
              <button type="button" onClick={() => { setAlertSeen(true); setNotice("Sample alert shown locally. No alert was sent."); }} className="rounded-xl border border-[#D8E0E8] bg-white px-3 py-2 text-sm font-semibold">Simulate risk alert</button>
            </div>
            {reports.map((report) => <ReportCard key={report.id} report={report} />)}
          </div>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Fictional incident queue</h2>
              <p className="mt-1 text-sm text-[#64748B]">Review actions update only this temporary page state.</p>
            </div>
            <button type="button" onClick={() => setAlertSeen(true)} className="rounded-xl border border-[#D8E0E8] bg-white px-3 py-2 text-sm font-semibold">Acknowledge sample SOS</button>
          </div>
          {alertSeen && <p role="status" className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">Sample SOS acknowledged in this demo. Nothing was dispatched.</p>}
          <div className="grid gap-3 md:grid-cols-2">
            {reports.map((report) => <ReportCard key={report.id} report={report} onReview={() => markReviewed(report.id)} />)}
          </div>
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8E0E8] bg-white p-5">
        <div>
          <h2 className="font-bold">Want a real account?</h2>
          <p className="mt-1 text-sm text-[#64748B]">Real submissions require sign-in. Authority roles are assigned separately.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/login" className="rounded-xl border border-[#D8E0E8] px-4 py-2 text-sm font-semibold">Sign in</Link>
          {isCitizen && <Link href="/signup" className="rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white">Create account</Link>}
        </div>
      </section>
    </div>
  );
}

function ReportCard({ report, onReview }: { report: DemoReport; onReview?: () => void }) {
  return (
    <article className="rounded-2xl border border-[#D8E0E8] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{report.id} · {report.category}</strong>
        <Pill tone={toneFor(report.status)}>{report.status.replaceAll("_", " ")}</Pill>
      </div>
      <p className="mt-2 text-sm text-[#64748B]">{report.area}</p>
      <p className="mt-2 text-sm">{report.summary}</p>
      {onReview && report.status === "submitted" && <button type="button" onClick={onReview} className="mt-3 rounded-lg bg-[#0B1D33] px-3 py-2 text-xs font-semibold text-white">Mark under review</button>}
    </article>
  );
}


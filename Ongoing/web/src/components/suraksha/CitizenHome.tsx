"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, ClipboardPlus, FolderOpen, Map, Siren } from "lucide-react";
import { formatLocation } from "@/lib/suraksha/domain";
import { label, Pill, toneFor } from "./ui";
import type { SessionUser } from "@/lib/suraksha/session-context";

const ACTIONS = [
  {
    href: "/report/incident",
    title: "Report incident",
    body: "File a safety concern with location and details.",
    image: "/brand/actions/report.jpg",
    icon: ClipboardPlus,
    accent: "text-teal-700 bg-teal-50",
  },
  {
    href: "/map",
    title: "Safety map",
    body: "Explore districts and reported concentrations.",
    image: "/brand/actions/map.jpg",
    icon: Map,
    accent: "text-sky-700 bg-sky-50",
  },
  {
    href: "/emergency",
    title: "Emergency SOS",
    body: "Call 112 or create an in-app emergency report.",
    image: "/brand/actions/alert.jpg",
    icon: Siren,
    accent: "text-rose-700 bg-rose-50",
  },
  {
    href: "/my-reports",
    title: "My reports",
    body: "Track verification status after authority review.",
    image: "/brand/actions/reports.jpg",
    icon: FolderOpen,
    accent: "text-amber-700 bg-amber-50",
  },
];

export function CitizenHome({ user }: { user: SessionUser }) {
  const [reports, setReports] = useState<
    { id: string; category: string; status: string; created_at: string; location: Parameters<typeof formatLocation>[0] }[]
  >([]);
  const [notices, setNotices] = useState<{ id: string; title: string; body: string }[]>([]);
  useEffect(() => {
    fetch("/api/suraksha/reports")
      .then((r) => r.json())
      .then((d) => setReports(d.reports || []))
      .catch(() => undefined);
    fetch("/api/suraksha/inbox")
      .then((r) => r.json())
      .then((d) => setNotices((d.notices || []).slice(0, 4)))
      .catch(() => undefined);
  }, []);

  const firstName = (user.name || "there").split(" ")[0];

  return (
    <div className="min-h-full bg-[linear-gradient(180deg,#eef6f8_0%,#f7fafc_40%,#eef4f8_100%)]">
      <section className="border-b border-[#d5dee8]/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1D33] text-lg font-extrabold text-white shadow-lg shadow-[#0B1D33]/20">
              {(firstName[0] || "A").toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-teal-700">Welcome back</p>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#0B1D33] sm:text-3xl">Hi, {firstName}</h1>
              <p className="mt-1 text-sm text-[#64748B]">Report a concern, check the map, or open emergency help.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/report/incident"
              className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(15,118,110,0.28)] transition hover:-translate-y-0.5"
            >
              <ClipboardPlus className="h-4 w-4" /> New report
            </Link>
            <Link
              href="/emergency"
              className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
            >
              <Siren className="h-4 w-4" /> Emergency
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#64748B]">Quick actions</p>
            <h2 className="mt-1 text-xl font-bold text-[#0B1D33]">What do you need?</h2>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex flex-col overflow-hidden rounded-[1.35rem] border border-[#d5dee8] bg-white shadow-[0_14px_40px_rgba(11,29,51,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_rgba(11,29,51,0.12)]"
              >
                <div className="flex aspect-[4/3] items-center justify-center bg-[#F1F7F9] px-3 pt-3">
                  <img
                    src={action.image}
                    alt=""
                    className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-2 border-t border-[#e8eef3] p-4">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${action.accent}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <h3 className="flex-1 text-base font-bold text-[#0B1D33]">{action.title}</h3>
                    <ArrowRight className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
                  </div>
                  <p className="text-sm leading-relaxed text-[#64748B]">{action.body}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 sm:px-6 lg:grid-cols-2">
        <div className="rounded-[1.35rem] border border-[#d5dee8] bg-white p-5 shadow-[0_12px_36px_rgba(11,29,51,0.06)] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[#0B1D33]">Your recent reports</h2>
            <Link href="/my-reports" className="text-sm font-semibold text-teal-700 hover:underline">
              See all
            </Link>
          </div>
          {reports.length === 0 && (
            <p className="rounded-2xl bg-[#F8FAFC] p-4 text-sm text-[#64748B]">
              No reports yet.{" "}
              <Link className="font-semibold text-teal-700" href="/report/incident">
                File the first one
              </Link>
              .
            </p>
          )}
          <div className="space-y-3">
            {reports.slice(0, 4).map((row) => (
              <article key={row.id} className="rounded-2xl border border-[#e8eef3] bg-[#F8FAFC] p-4 transition hover:border-teal-200 hover:bg-white">
                <div className="flex justify-between gap-3">
                  <strong className="text-sm text-[#0B1D33]">{row.category}</strong>
                  <Pill tone={toneFor(row.status)}>{label(row.status)}</Pill>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  {row.id} · {formatLocation(row.location)}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-[1.35rem] border border-[#d5dee8] bg-white p-5 shadow-[0_12px_36px_rgba(11,29,51,0.06)] sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#0B1D33]">Notifications</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">In-app notices only. Nothing is sent to a phone.</p>
            </div>
            <Bell className="h-5 w-5 text-teal-700" />
          </div>
          {notices.length === 0 && <p className="rounded-2xl bg-[#F8FAFC] p-4 text-sm text-[#64748B]">No notifications yet.</p>}
          <div className="space-y-3">
            {notices.map((note) => (
              <article key={note.id} className="rounded-2xl border border-[#e8eef3] bg-[#F8FAFC] p-4">
                <strong className="text-sm text-[#0B1D33]">{note.title}</strong>
                <p className="mt-1 text-sm text-[#64748B]">{note.body}</p>
              </article>
            ))}
          </div>
          <Link href="/resources" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
            Safety resources <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}

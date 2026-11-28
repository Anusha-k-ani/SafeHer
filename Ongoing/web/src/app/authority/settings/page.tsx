"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { JurisdictionBar } from "@/components/suraksha/JurisdictionBar";
import { useSession } from "@/lib/suraksha/session-context";

const PREF_KEY = "suraksha.notify_prefs";

type Prefs = {
  sos: boolean;
  reports: boolean;
  assignments: boolean;
  lights: boolean;
};

const DEFAULT_PREFS: Prefs = { sos: true, reports: true, assignments: true, lights: true };

export default function SettingsPage() {
  const { user, loading } = useSession();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [demoAuth, setDemoAuth] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
    fetch("/api/suraksha/inbox", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.overview?.demo_auth != null) setDemoAuth(Boolean(d.overview.demo_auth));
        else if (d?.platform?.demo_auth != null) setDemoAuth(Boolean(d.platform.demo_auth));
      })
      .catch(() => setDemoAuth(null));
  }, []);

  function updatePref(key: keyof Prefs, value: boolean) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  const role = user?.role || "—";
  const isAdmin = role === "admin";
  const canAudit = role === "admin" || role === "supervisor";

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Signed-in account</h2>
        {loading ? (
          <p className="mt-2 text-sm text-[var(--muted)]">Loading session…</p>
        ) : user ? (
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Name</dt>
              <dd className="font-semibold text-[var(--navy)]">{user.name || user.username}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Username</dt>
              <dd className="font-semibold text-[var(--navy)]">{user.username}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Role</dt>
              <dd className="font-semibold capitalize text-[var(--navy)]">{role}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Mode</dt>
              <dd className="font-semibold text-[var(--navy)]">
                {demoAuth === null ? "—" : demoAuth ? "Demo accounts enabled" : "Production auth"}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm text-red-600">
            No session. <Link href="/login?kind=authority" className="underline">Sign in</Link>
          </p>
        )}
        {demoAuth ? (
          <p className="mt-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-900">
            Demo badge: local usernames (admin / supervisor / reviewer / patrol / municipal) use password{" "}
            <strong>suraksha-demo</strong>. Not operational police credentials.
          </p>
        ) : null}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[var(--navy)]">Jurisdiction preference</h2>
        <p className="text-sm text-[var(--muted)]">
          Soft demo scope stored in this browser only. It does not yet filter API data by station.
        </p>
        <JurisdictionBar />
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">In-app notification preferences</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Local UI hints only — SurakshaSetu does not send SMS, email, or push. Unchecking does not stop server notices; it is a booth reminder.
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          {(
            [
              ["sos", "Emergency (SOS) updates"],
              ["reports", "Incident report updates"],
              ["assignments", "Patrol assignment updates"],
              ["lights", "Streetlight / infrastructure updates"],
            ] as const
          ).map(([key, label]) => (
            <li key={key} className="flex items-center gap-3">
              <input
                id={`pref-${key}`}
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => updatePref(key, e.target.checked)}
                className="h-4 w-4"
              />
              <label htmlFor={`pref-${key}`}>{label}</label>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Current safety scoring defaults</h2>
        <p className="mt-1 text-[var(--muted)]">
          Rules are fixed for this deployment so scores stay consistent and auditable. They cannot be edited here.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[var(--muted)]">
          <li>Hotspot areas are grouped on an approximate 1 km grid.</li>
          <li>A hotspot needs at least 3 verified reports in that area.</li>
          <li>High concern: 8 or more reports, or 5 or more with harassment share at least 40%.</li>
          <li>Medium concern: 4 or more reports.</li>
          <li>Only verified reports and clearly labelled sample rows are included.</li>
          <li>District crime totals are context only — never street pins.</li>
          <li>Emerging / persistent / declining classes use 14-day windows as documented in Help.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Quick links</h2>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <Link className="rounded-xl border border-[var(--border)] px-3 py-2 font-semibold text-indigo-600" href="/authority/quality">
            Data quality
          </Link>
          {canAudit ? (
            <Link className="rounded-xl border border-[var(--border)] px-3 py-2 font-semibold text-indigo-600" href="/authority/audit">
              Audit logs
            </Link>
          ) : null}
          {isAdmin ? (
            <>
              <Link className="rounded-xl border border-[var(--border)] px-3 py-2 font-semibold text-indigo-600" href="/authority/accounts">
                Accounts & Units
              </Link>
              <Link className="rounded-xl border border-[var(--border)] px-3 py-2 font-semibold text-indigo-600" href="/authority/data">
                Admin Control
              </Link>
            </>
          ) : null}
          <Link className="rounded-xl border border-[var(--border)] px-3 py-2 font-semibold text-indigo-600" href="/authority/help">
            Help
          </Link>
        </div>
        <p className="mt-3 text-sm text-[var(--muted)]">
          Public registration creates citizen accounts only. Authority access requires an assigned role and does not create operational police credentials.
        </p>
      </section>
    </div>
  );
}

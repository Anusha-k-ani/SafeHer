import { requireRoles } from "@/lib/suraksha/guard";
import Link from "next/link";

export default async function HelpPage() {
  await requireRoles(["supervisor", "reviewer", "admin", "patrol", "municipal"], "/authority/help");
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <p className="text-sm text-[var(--muted)]">
        Short guidance for daily work in SurakshaSetu. This application records reports and alerts in-app. It does not replace calling 112.
      </p>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Review a report</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[var(--muted)]">
          <li>Open <Link className="font-semibold text-indigo-600" href="/authority/incidents">Reports</Link>.</li>
          <li>Read the category, description, location, and time.</li>
          <li>Choose <strong>Review</strong> to mark it Under Review.</li>
          <li>Choose <strong>Mark as Verified</strong> when the report is accepted, or <strong>Flag report</strong> if it is invalid or duplicate.</li>
        </ol>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Handle an emergency submission</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[var(--muted)]">
          <li>Open <Link className="font-semibold text-indigo-600" href="/authority/alerts?view=sos">Emergency Reports</Link>.</li>
          <li>Check the location and submission time.</li>
          <li>Acknowledge the report so others know it has been seen.</li>
          <li>Assign an in-app unit if your role allows it, then resolve when appropriate.</li>
        </ol>
        <p className="mt-2 text-sm text-amber-800">
          Assigning a unit only creates an in-app task. It does not dispatch police, send SMS, or call 112.
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Understand Risk Alerts</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Risk Alerts highlight areas with concentrated verified reports. They are not the same as a single emergency submission.
          Each alert shows the area, concern level, number of verified reports, and when activity was last seen.
        </p>
        <p className="mt-2 text-sm">
          <Link className="font-semibold text-indigo-600" href="/authority/alerts?view=risk">Open Risk Alerts →</Link>
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Use the Safety Map</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          The Safety Map shows reported and verified incidents, safety hotspots, and streetlights where data is available.
          Turn layers on or off to focus on what you need. An area with no reports is not marked safe.
        </p>
        <p className="mt-2 text-sm">
          <Link className="font-semibold text-indigo-600" href="/authority/map">Open Safety Map →</Link>
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold text-[var(--navy)]">Manage assigned work</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Patrol officers use <Link className="font-semibold text-indigo-600" href="/authority/my-tasks">My tasks</Link> for in-app tasks.
          Supervisors create assignments from <Link className="font-semibold text-indigo-600" href="/authority/patrol">Assignments</Link>.
          Municipal officers use <Link className="font-semibold text-indigo-600" href="/authority/municipal">Municipal work</Link> for streetlight follow-up.
          Notices stay in <Link className="font-semibold text-indigo-600" href="/authority/notifications">Notifications</Link>.
        </p>
      </section>
    </main>
  );
}

import { requireRoles } from "@/lib/suraksha/guard";

export default async function SettingsPage() {
  await requireRoles(["supervisor", "reviewer", "admin"], "/authority/settings");
  return (
    <main className="space-y-4 p-4">
      <h1 className="text-2xl font-bold text-[#17324D]">Settings</h1>
      <p className="text-sm text-[#64748B]">
        Safety scoring rules are fixed for this deployment. They cannot be changed from this screen, so scores stay consistent and auditable.
      </p>
      <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm text-[#1F2937] space-y-2">
        <h2 className="font-semibold text-[#17324D]">Current safety scoring defaults</h2>
        <ul className="list-disc pl-5 text-[#64748B] space-y-1">
          <li>Hotspot areas are grouped on an approximate 1 km grid.</li>
          <li>A hotspot needs at least 3 verified reports in that area.</li>
          <li>High concern: 8 or more reports, or 5 or more with harassment share at least 40%.</li>
          <li>Medium concern: 4 or more reports.</li>
          <li>Only verified reports and clearly labelled sample rows are included.</li>
          <li>District crime totals are shown for context only. They are never treated as street locations.</li>
          <li>District labels use Karnataka boundary data when available.</li>
          <li>Emerging: at least 3 verified reports in the last 14 days, and fewer than 3 in the 14 days before that.</li>
          <li>Persistent: the minimum is met in both windows, and the recent count is at least 70% of the earlier window.</li>
          <li>Declining observed: the earlier window met the minimum and the recent count is under half. This does not mean the area is safer.</li>
          <li>Report concern, streetlight/environment concern, and patrol priority stay separate. Patrol priority is not calculated here.</li>
        </ul>
      </section>
      <section className="rounded-2xl border border-[#D8E0E8] bg-white p-4 text-sm text-[#64748B]">
        <h2 className="font-semibold text-[#17324D]">Accounts</h2>
        <p className="mt-2">Public registration creates citizen accounts only. Authority access requires a separately assigned role and does not create operational police credentials.</p>
      </section>
    </main>
  );
}

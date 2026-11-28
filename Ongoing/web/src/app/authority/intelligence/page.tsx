import { HotspotBoard, IntelligenceBoard } from "@/components/suraksha/Workspaces";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function Page() {
  await requireRoles(["supervisor", "reviewer", "admin"], "/authority/intelligence");
  return (
    <div className="space-y-8 p-4 sm:p-6">
      <section>
        <h2 className="mb-3 text-lg font-bold text-[var(--navy)]">Safety hotspots</h2>
        <HotspotBoard />
      </section>
      <section className="border-t border-[var(--border)] pt-6">
        <IntelligenceBoard />
      </section>
    </div>
  );
}

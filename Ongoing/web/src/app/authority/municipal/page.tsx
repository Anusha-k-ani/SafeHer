import { LightsBoard } from "@/components/suraksha/Workspaces";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function AuthorityMunicipalPage() {
  const session = await requireRoles(["municipal", "admin", "supervisor"], "/authority/municipal");
  return (
    <div className="p-4 sm:p-6">
      <p className="mb-4 text-sm text-[var(--muted)]">
        Municipal repair workflow for streetlight tickets. Status changes are in-app only — not an external work-order system.
      </p>
      <LightsBoard role={session.role as "municipal" | "admin" | "supervisor"} />
    </div>
  );
}

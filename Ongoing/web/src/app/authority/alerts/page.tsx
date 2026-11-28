import { Suspense } from "react";
import { AuthorityAlertsPage } from "@/components/suraksha/AuthorityAlertsPage";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function Page() {
  const session = await requireRoles(["supervisor", "reviewer", "admin"], "/authority/alerts");
  return (
    <Suspense fallback={<p className="p-4 text-sm text-[var(--muted)]">Loading alerts…</p>}>
      <AuthorityAlertsPage role={session.role as "supervisor" | "reviewer" | "admin"} />
    </Suspense>
  );
}

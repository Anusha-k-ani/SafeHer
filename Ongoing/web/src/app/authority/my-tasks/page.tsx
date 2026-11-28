import { PatrolMobile } from "@/components/suraksha/Workspaces";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function AuthorityMyTasksPage() {
  await requireRoles(["patrol", "supervisor", "admin"], "/authority/my-tasks");
  return (
    <div className="p-4 sm:p-6">
      <p className="mb-4 text-sm text-[var(--muted)]">
        Field task list for in-app patrol assignments. Completing a task does not confirm radio dispatch or a 112 response.
      </p>
      <PatrolMobile />
    </div>
  );
}
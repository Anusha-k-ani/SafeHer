import { IncidentManagement } from "@/components/suraksha/IncidentManagement";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function Page() {
  const session = await requireRoles(["supervisor", "reviewer", "admin"], "/authority/incidents");
  return <IncidentManagement role={session.role as "supervisor" | "reviewer" | "admin"} />;
}

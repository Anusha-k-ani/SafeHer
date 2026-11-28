import { requireRoles } from "@/lib/suraksha/guard";
import { AuditBoard } from "@/components/suraksha/AuditBoard";

export default async function AuditPage() {
  await requireRoles(["supervisor", "admin"], "/authority/audit");
  return <AuditBoard />;
}

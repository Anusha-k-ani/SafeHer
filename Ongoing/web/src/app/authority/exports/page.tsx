import { requireRoles } from "@/lib/suraksha/guard";
import { ExportsBoard } from "@/components/suraksha/ExportsBoard";

export default async function ExportsPage() {
  await requireRoles(["supervisor", "reviewer", "admin"], "/authority/exports");
  return <ExportsBoard />;
}

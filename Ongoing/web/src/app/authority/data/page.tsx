import { AdminDataControl } from "@/components/suraksha/AdminDataControl";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function AdminDataPage() {
  await requireRoles(["admin"], "/authority/data");
  return <AdminDataControl />;
}

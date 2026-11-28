import { AuthoritySafetyMap } from "@/components/suraksha/AuthoritySafetyMap";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function Page() {
  await requireRoles(["supervisor", "reviewer", "admin", "patrol", "municipal"], "/authority/map");
  return <AuthoritySafetyMap />;
}

import { AccountsUnitsBoard } from "@/components/suraksha/AccountsUnitsBoard";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function AccountsPage() {
  await requireRoles(["admin"], "/authority/accounts");
  return <AccountsUnitsBoard />;
}

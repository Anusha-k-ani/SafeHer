import { NotificationsInbox } from "@/components/suraksha/NotificationsInbox";
import { requireRoles } from "@/lib/suraksha/guard";

export default async function AuthorityNotificationsPage() {
  await requireRoles(["supervisor", "reviewer", "admin", "patrol", "municipal"], "/authority/notifications");
  return <NotificationsInbox compact />;
}

import { requireRoles } from "@/lib/suraksha/guard";
import { AuthorityShell } from "@/components/suraksha/AuthorityShell";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await requireRoles(["supervisor", "reviewer", "admin", "patrol", "municipal"], "/authority");
  return (
    <AuthorityShell role={session.role as "supervisor" | "reviewer" | "admin" | "patrol" | "municipal"}>
      {children}
    </AuthorityShell>
  );
}

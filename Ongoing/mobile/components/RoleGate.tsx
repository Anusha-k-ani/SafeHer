import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { homeFor, type Role } from "@/lib/types";
import { LoadingBlock } from "./ui";

export function RoleGate({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingBlock />;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (!allow.includes(user.role)) return <Redirect href={homeFor(user.role) as any} />;
  return <>{children}</>;
}

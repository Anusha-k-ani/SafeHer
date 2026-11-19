import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, ErrorText, LoadingBlock, Muted, Stat, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchInbox } from "@/lib/suraksha";
import { useAuth } from "@/lib/auth";
import { colors } from "@/constants/theme";

export default function AdminDashboard() {
  const { logout, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchInbox();
      setOverview((data.overview as Record<string, unknown>) || null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  if (loading) return <LoadingBlock />;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, backgroundColor: colors.bg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Title>Admin dashboard</Title>
      <Muted>{user?.name}</Muted>
      <ErrorText>{error}</ErrorText>
      <Stat label="Reports waiting" value={String(overview?.reports_waiting ?? "—")} />
      <Stat label="Active SOS" value={String(overview?.active_sos ?? "—")} />
      <Stat label="Open lights" value={String(overview?.open_lights ?? "—")} />
      <Stat label="Units available" value={String(overview?.units_available ?? "—")} />
      <Card>
        <Button label="Authority workspace" onPress={() => router.push("/(authority)/(tabs)")} />
        <Button label="Sign out" variant="ghost" onPress={() => void logout().then(() => router.replace("/(auth)/login"))} />
      </Card>
    </ScrollView>
  );
}

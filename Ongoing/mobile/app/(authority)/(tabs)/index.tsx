import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, LoadingBlock, Muted, Screen, Stat, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { fetchInbox } from "@/lib/suraksha";
import type { Overview } from "@/lib/types";

export default function AuthorityOverview() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await fetchInbox();
      setOverview(data.overview);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        <Card>
          <Title>Authority workspace</Title>
          <Muted>
            {user?.name} · {user?.role}
          </Muted>
          {error ? <Muted>{error}</Muted> : null}
        </Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Stat label="Active SOS" value={overview?.active_sos ?? 0} />
          <Stat label="Unacked SOS" value={overview?.unacknowledged_sos ?? 0} />
          <Stat label="Reports waiting" value={overview?.reports_waiting ?? 0} />
          <Stat label="Open lights" value={overview?.open_lights ?? 0} />
          <Stat label="Units available" value={overview?.units_available ?? 0} />
          <Stat label="Units assigned" value={overview?.units_assigned ?? 0} />
        </View>
      </ScrollView>
    </Screen>
  );
}

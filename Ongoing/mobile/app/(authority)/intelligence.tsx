import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { fetchAnalysis } from "@/lib/suraksha";

export default function IntelligenceScreen() {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await fetchAnalysis("summary");
      setSummary(data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis unavailable");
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
          <Title>Intelligence summary</Title>
          {error ? <Muted>{error}</Muted> : <Muted>{JSON.stringify(summary, null, 2).slice(0, 1200)}</Muted>}
        </Card>
      </ScrollView>
    </Screen>
  );
}

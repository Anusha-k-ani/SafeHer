import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, EmptyState, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { fetchAnalysis } from "@/lib/suraksha";

export default function DistrictsScreen() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = (await fetchAnalysis("areas")) as any;
      setRows(Array.isArray(data) ? data.slice(0, 40) : Array.isArray(data?.areas) ? data.areas.slice(0, 40) : []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "District data unavailable");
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
        <Title>District / area signals</Title>
        {error ? <Muted>{error}</Muted> : null}
        {!rows.length ? <EmptyState title="No area rows" body={error || "Analysis areas file missing."} /> : null}
        {rows.map((row, index) => (
          <Card key={String(row.area || row.district || index)}>
            <Title>{row.area || row.district || `Area ${index + 1}`}</Title>
            <Muted>{JSON.stringify(row).slice(0, 220)}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

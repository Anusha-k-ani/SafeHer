import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, LoadingBlock, Muted, Screen, Stat, Title } from "@/components/ui";
import { fetchInbox, fetchReports } from "@/lib/suraksha";

export default function QualityScreen() {
  const [stats, setStats] = useState({ total: 0, verified: 0, flagged: 0, waiting: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [reports, inbox] = await Promise.all([fetchReports(), fetchInbox()]);
      setStats({
        total: reports.reports.length,
        verified: reports.reports.filter((r) => r.status === "verified").length,
        flagged: reports.reports.filter((r) => r.status === "flagged").length,
        waiting: inbox.overview?.reports_waiting ?? 0,
      });
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Quality metrics unavailable");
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
          <Title>Quality</Title>
          {error ? <Muted>{error}</Muted> : <Muted>Report review quality snapshot from live Suraksha data.</Muted>}
        </Card>
        <Stat label="Total reports" value={stats.total} />
        <Stat label="Verified" value={stats.verified} />
        <Stat label="Flagged" value={stats.flagged} />
        <Stat label="Waiting" value={stats.waiting} />
      </ScrollView>
    </Screen>
  );
}

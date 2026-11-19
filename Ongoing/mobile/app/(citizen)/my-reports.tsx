import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, EmptyState, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { fetchLights, fetchReports } from "@/lib/suraksha";
import { formatLocation, type IncidentReport, type StreetlightReport } from "@/lib/types";

export default function MyReportsScreen() {
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [lights, setLights] = useState<StreetlightReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [r, l] = await Promise.all([fetchReports(), fetchLights()]);
      setReports(r.reports);
      setLights(l.lights);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports");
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
        <Title>My reports</Title>
        {error ? <Muted>{error}</Muted> : null}
        {!reports.length && !lights.length ? (
          <EmptyState title="No reports yet" body="Incidents and streetlight tickets you file will show here." />
        ) : null}
        {reports.map((report) => (
          <Card key={report.id}>
            <Pill label={report.status} tone={report.status === "verified" ? "ok" : report.status === "flagged" ? "bad" : "warn"} />
            <Title>{report.category}</Title>
            <Muted>{formatLocation(report.location)}</Muted>
            <Muted>{new Date(report.created_at).toLocaleString()}</Muted>
          </Card>
        ))}
        {lights.map((light) => (
          <Card key={light.id}>
            <Pill label={light.status} tone="neutral" />
            <Title>{light.fault}</Title>
            <Muted>{formatLocation(light.location)}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

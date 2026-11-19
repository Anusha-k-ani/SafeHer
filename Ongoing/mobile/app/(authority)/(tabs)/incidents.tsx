import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { fetchReports, reviewReport } from "@/lib/suraksha";
import { formatLocation, type IncidentReport } from "@/lib/types";

export default function IncidentsScreen() {
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await fetchReports();
      setReports(data.reports);
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function setStatus(id: string, status: IncidentReport["status"]) {
    try {
      await reviewReport(id, status);
      await load();
    } catch (err) {
      Alert.alert("Update failed", err instanceof Error ? err.message : "Could not update");
    }
  }

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        {!reports.length ? <EmptyState title="No incidents" body="Citizen incident reports will appear here." /> : null}
        {reports.map((report) => (
          <Card key={report.id}>
            <Pill label={report.status} tone={report.status === "verified" ? "ok" : report.status === "flagged" ? "bad" : "warn"} />
            <Title>{report.category}</Title>
            <Muted>{formatLocation(report.location)}</Muted>
            <Muted>{report.description || "No description"}</Muted>
            {report.status === "submitted" ? (
              <>
                <Button label="Under review" onPress={() => setStatus(report.id, "under_review")} />
                <Button label="Verify" variant="secondary" onPress={() => setStatus(report.id, "verified")} />
                <Button label="Flag" variant="danger" onPress={() => setStatus(report.id, "flagged")} />
              </>
            ) : null}
            {report.status === "under_review" ? (
              <>
                <Button label="Verify" onPress={() => setStatus(report.id, "verified")} />
                <Button label="Flag" variant="danger" onPress={() => setStatus(report.id, "flagged")} />
              </>
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

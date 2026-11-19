import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { fetchSos, fetchTasks, patchSos } from "@/lib/suraksha";
import { formatLocation, nextSosStatuses, type PatrolUnit, type SosAlert } from "@/lib/types";

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [units, setUnits] = useState<PatrolUnit[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [sos, tasks] = await Promise.all([fetchSos(), fetchTasks()]);
      setAlerts(sos.alerts);
      setUnits(tasks.units);
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to load alerts");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function advance(id: string, status: SosAlert["status"]) {
    try {
      await patchSos({ id, status });
      await load();
    } catch (err) {
      Alert.alert("Update failed", err instanceof Error ? err.message : "Could not update");
    }
  }

  async function assign(id: string) {
    const unit = units.find((u) => u.availability === "available") || units[0];
    if (!unit) {
      Alert.alert("No units", "No patrol units available to assign.");
      return;
    }
    try {
      await patchSos({ id, action: "assign", unit_id: unit.id });
      await load();
    } catch (err) {
      Alert.alert("Assign failed", err instanceof Error ? err.message : "Could not assign");
    }
  }

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        {!alerts.length ? <EmptyState title="No SOS alerts" /> : null}
        {alerts.map((alert) => (
          <Card key={alert.id}>
            <Pill label={alert.status} tone="bad" />
            <Title>SOS {alert.id.slice(0, 8)}</Title>
            <Muted>{formatLocation(alert.location)}</Muted>
            <Muted>{alert.user_message}</Muted>
            {nextSosStatuses(alert.status).includes("acknowledged") ? (
              <Button label="Acknowledge" onPress={() => advance(alert.id, "acknowledged")} />
            ) : null}
            {nextSosStatuses(alert.status).includes("unit_assigned") || alert.status === "acknowledged" ? (
              <Button label="Assign unit" variant="secondary" onPress={() => assign(alert.id)} />
            ) : null}
            {nextSosStatuses(alert.status).includes("resolved") ? (
              <Button label="Resolve" onPress={() => advance(alert.id, "resolved")} />
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

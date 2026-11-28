import { useCallback, useMemo, useState } from "react";
import { Alert, RefreshControl, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, ErrorText, LoadingBlock, Muted, Pill, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchTasks, patchTask } from "@/lib/suraksha";
import type { PatrolTask, PatrolUnit } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { patrolRealtimeSpecs, useRealtimeOrPoll } from "@/lib/realtime";
import { colors } from "@/constants/theme";

export default function PatrolHome() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [tasks, setTasks] = useState<PatrolTask[]>([]);
  const [units, setUnits] = useState<PatrolUnit[]>([]);

  const myUnit = useMemo(
    () => units.find((unit) => unit.member_user_id === user?.id) ?? null,
    [units, user?.id],
  );
  const onDuty = myUnit?.availability === "available" || myUnit?.availability === "assigned";

  const load = useCallback(async (quiet = false) => {
    setError("");
    if (!quiet) setRefreshing(true);
    try {
      const data = await fetchTasks();
      setTasks(data.tasks);
      setUnits(data.units);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  useRealtimeOrPoll(patrolRealtimeSpecs(), () => void load(true));

  async function setDuty(on: boolean) {
    if (!myUnit) {
      Alert.alert("No unit", "Your patrol account is not linked to a unit yet.");
      return;
    }
    try {
      let lat: number | null = null;
      let lon: number | null = null;
      if (on) {
        try {
          const Location = await import("expo-location");
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === "granted") {
            const cur = await Location.getCurrentPositionAsync({});
            lat = cur.coords.latitude;
            lon = cur.coords.longitude;
          }
        } catch {
          /* depot coords remain until GPS available */
        }
      }
      await patchTask({
        action: "availability",
        unit_id: myUnit.id,
        availability: on ? "available" : "unavailable",
        lat,
        lon,
      });
      await load(true);
    } catch (err) {
      Alert.alert("Duty update failed", err instanceof ApiError ? err.message : "Error");
    }
  }

  if (loading) return <LoadingBlock />;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, backgroundColor: colors.bg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />}
    >
      <Title>Patrol inbox</Title>
      <Muted>{user?.name}</Muted>
      <Card>
        <Pill label={onDuty ? "On duty" : "Off duty"} />
        <Muted>{myUnit ? `${myUnit.name} · ${myUnit.district}` : "Unit link pending"}</Muted>
        <Button label={onDuty ? "End duty" : "Start duty"} onPress={() => void setDuty(!onDuty)} />
      </Card>
      <ErrorText>{error}</ErrorText>
      {!tasks.length ? <EmptyState title="No assigned tasks" body="New SOS and incident tasks appear here." /> : null}
      {tasks.map((task) => (
        <Card key={task.id}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
            <Pill label={String(task.status)} />
            {task.sos_id ? <Pill label="SOS" /> : null}
            {task.report_id ? <Pill label="Report" /> : null}
          </View>
          <Title>{task.type}</Title>
          <Muted>{task.instruction || task.id}</Muted>
          {task.latitude != null && task.longitude != null ? (
            <Muted>
              {task.latitude.toFixed(4)}, {task.longitude.toFixed(4)}
            </Muted>
          ) : null}
          <Button label="Open task" onPress={() => router.push(`/(patrol)/${task.id}`)} />
        </Card>
      ))}
      <Button label="Sign out" variant="ghost" onPress={() => void logout().then(() => router.replace("/"))} />
    </ScrollView>
  );
}

import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { fetchLights, patchLight } from "@/lib/suraksha";
import { formatLocation, nextLightStatuses, type StreetlightReport } from "@/lib/types";

export default function LightsBoardScreen() {
  const [lights, setLights] = useState<StreetlightReport[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await fetchLights();
      setLights(data.lights);
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to load lights");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function advance(id: string, status: StreetlightReport["status"]) {
    try {
      await patchLight({ id, status });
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
        {!lights.length ? <EmptyState title="No light tickets" /> : null}
        {lights.map((light) => (
          <Card key={light.id}>
            <Pill label={light.status} />
            <Title>{light.fault}</Title>
            <Muted>{formatLocation(light.location)}</Muted>
            {nextLightStatuses(light.status).slice(0, 2).map((status) => (
              <Button key={status} label={`Mark ${status}`} onPress={() => advance(light.id, status)} />
            ))}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

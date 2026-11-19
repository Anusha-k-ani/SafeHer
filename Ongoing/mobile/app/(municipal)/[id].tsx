import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Button, Card, ErrorText, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchLights, patchLight } from "@/lib/suraksha";
import type { StreetlightReport } from "@/lib/types";
import { openMapsAt } from "@/lib/helplines";
import { coordsOf } from "@/lib/coords";

export default function MunicipalLightDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [light, setLight] = useState<StreetlightReport | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchLights();
      setLight(data.lights.find((item) => item.id === id) || null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  async function setStatus(status: StreetlightReport["status"]) {
    if (!id) return;
    try {
      await patchLight({ id, status });
      await load();
    } catch (err) {
      Alert.alert("Failed", err instanceof ApiError ? err.message : "Error");
    }
  }

  if (loading) return <LoadingBlock />;
  if (!light) {
    return (
      <Screen>
        <Title>Ticket not found</Title>
        <ErrorText>{error || `No light ${id}`}</ErrorText>
      </Screen>
    );
  }

  const coords = coordsOf(light as any);

  return (
    <Screen>
      <Title>{light.fault}</Title>
      <Pill label={String(light.status)} tone="warn" />
      <ErrorText>{error}</ErrorText>
      <Card>
        <Muted>{light.description || light.id}</Muted>
        {coords ? <Button label="Open map" variant="secondary" onPress={() => void openMapsAt(coords.lat, coords.lon)} /> : null}
        <Button label="Accept" onPress={() => void setStatus("accepted")} />
        <Button label="Work assigned" variant="secondary" onPress={() => void setStatus("work_assigned")} />
        <Button label="Repair in progress" onPress={() => void setStatus("repair_in_progress")} />
        <Button label="Repair completed" onPress={() => void setStatus("repair_completed")} />
        <Button label="Awaiting verification" variant="secondary" onPress={() => void setStatus("awaiting_verification")} />
      </Card>
    </Screen>
  );
}

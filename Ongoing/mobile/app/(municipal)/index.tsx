import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, ErrorText, LoadingBlock, Muted, Pill, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchLights } from "@/lib/suraksha";
import type { StreetlightReport } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { colors } from "@/constants/theme";

export default function MunicipalHome() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lights, setLights] = useState<StreetlightReport[]>([]);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchLights();
      setLights(data.lights);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  if (loading) return <LoadingBlock />;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, backgroundColor: colors.bg, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      <Title>Municipal</Title>
      <Muted>{user?.name}</Muted>
      <ErrorText>{error}</ErrorText>
      {!lights.length ? <EmptyState title="No light tickets" /> : null}
      {lights.map((light) => (
        <Card key={light.id}>
          <Pill label={String(light.status)} tone="warn" />
          <Title>{light.fault}</Title>
          <Muted>{light.description || light.id}</Muted>
          <Button label="Open ticket" onPress={() => router.push(`/(municipal)/${light.id}`)} />
        </Card>
      ))}
      <Button label="Sign out" variant="ghost" onPress={() => void logout().then(() => router.replace("/(auth)/login"))} />
    </ScrollView>
  );
}

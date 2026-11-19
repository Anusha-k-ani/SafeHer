import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, ErrorText, LoadingBlock, Muted, Pill, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchTasks } from "@/lib/suraksha";
import type { PatrolTask } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { colors } from "@/constants/theme";

export default function PatrolHome() {
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tasks, setTasks] = useState<PatrolTask[]>([]);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchTasks();
      setTasks(data.tasks);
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
      <Title>Patrol</Title>
      <Muted>{user?.name}</Muted>
      <ErrorText>{error}</ErrorText>
      {!tasks.length ? <EmptyState title="No assigned tasks" /> : null}
      {tasks.map((task) => (
        <Card key={task.id}>
          <Pill label={String(task.status)} />
          <Title>{task.type}</Title>
          <Muted>{task.instruction || task.id}</Muted>
          <Button label="Open task" onPress={() => router.push(`/(patrol)/${task.id}`)} />
        </Card>
      ))}
      <Button label="Sign out" variant="ghost" onPress={() => void logout().then(() => router.replace("/(auth)/login"))} />
    </ScrollView>
  );
}

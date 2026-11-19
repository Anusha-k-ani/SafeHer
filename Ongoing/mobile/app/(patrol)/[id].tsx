import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Button, Card, ErrorText, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchTasks, patchTask } from "@/lib/suraksha";
import type { PatrolTask } from "@/lib/types";
import { openMapsAt } from "@/lib/helplines";

export default function PatrolTaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [task, setTask] = useState<PatrolTask | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await fetchTasks();
      setTask(data.tasks.find((item) => item.id === id) || null);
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

  async function setStatus(status: PatrolTask["status"]) {
    if (!id) return;
    try {
      await patchTask({ id, status });
      await load();
    } catch (err) {
      Alert.alert("Failed", err instanceof ApiError ? err.message : "Error");
    }
  }

  if (loading) return <LoadingBlock />;
  if (!task) {
    return (
      <Screen>
        <Title>Task not found</Title>
        <ErrorText>{error || `No task ${id}`}</ErrorText>
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>{task.type}</Title>
      <Pill label={String(task.status)} />
      <ErrorText>{error}</ErrorText>
      <Card>
        <Muted>{task.instruction || "No instruction"}</Muted>
        <Muted>{task.district || ""}</Muted>
        {task.latitude != null && task.longitude != null ? (
          <Button
            label="Open navigation"
            variant="secondary"
            onPress={() => void openMapsAt(Number(task.latitude), Number(task.longitude))}
          />
        ) : null}
        <Button label="Acknowledge" onPress={() => void setStatus("acknowledged")} />
        <Button label="Responding" variant="secondary" onPress={() => void setStatus("responding")} />
        <Button label="Arrived" onPress={() => void setStatus("arrived")} />
        <Button label="Complete" onPress={() => void setStatus("completed")} />
      </Card>
    </Screen>
  );
}

import { useCallback, useState } from "react";
import { Alert, RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Button, Card, EmptyState, Field, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { createTask, fetchTasks } from "@/lib/suraksha";
import type { PatrolTask, PatrolUnit } from "@/lib/types";

export default function PatrolBoardScreen() {
  const [tasks, setTasks] = useState<PatrolTask[]>([]);
  const [units, setUnits] = useState<PatrolUnit[]>([]);
  const [instruction, setInstruction] = useState("Check reported hotspot");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await fetchTasks();
      setTasks(data.tasks);
      setUnits(data.units);
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function assignTask() {
    const unit = units.find((u) => u.availability === "available") || units[0];
    if (!unit) {
      Alert.alert("No units", "Create or free a patrol unit first.");
      return;
    }
    try {
      await createTask({
        type: "patrol_check",
        unit_id: unit.id,
        instruction,
        district: unit.district,
      });
      setInstruction("Check reported hotspot");
      await load();
    } catch (err) {
      Alert.alert("Failed", err instanceof Error ? err.message : "Could not create task");
    }
  }

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        <Card>
          <Title>Create patrol task</Title>
          <Field label="Instruction" value={instruction} onChangeText={setInstruction} />
          <Muted>Units available: {units.filter((u) => u.availability === "available").length}</Muted>
          <Button label="Assign task" onPress={assignTask} />
        </Card>
        {!tasks.length ? <EmptyState title="No patrol tasks" /> : null}
        {tasks.map((task) => (
          <Card key={task.id}>
            <Pill label={task.status} />
            <Title>{task.type}</Title>
            <Muted>{task.instruction}</Muted>
            <Muted>Unit: {task.unit_id || "unassigned"}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

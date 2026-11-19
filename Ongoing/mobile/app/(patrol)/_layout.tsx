import { Stack } from "expo-router";
import { RoleGate } from "@/components/RoleGate";
import { colors } from "@/constants/theme";

export default function PatrolLayout() {
  return (
    <RoleGate allow={["patrol", "admin", "supervisor"]}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.brandDark },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Patrol tasks" }} />
        <Stack.Screen name="[id]" options={{ title: "Task detail" }} />
      </Stack>
    </RoleGate>
  );
}

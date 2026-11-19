import { Stack } from "expo-router";
import { RoleGate } from "@/components/RoleGate";
import { colors } from "@/constants/theme";

export default function MunicipalLayout() {
  return (
    <RoleGate allow={["municipal", "admin", "supervisor"]}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.brandDark },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "Municipal lights" }} />
        <Stack.Screen name="[id]" options={{ title: "Light ticket" }} />
      </Stack>
    </RoleGate>
  );
}

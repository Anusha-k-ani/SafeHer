import { Stack } from "expo-router";
import { RoleGate } from "@/components/RoleGate";
import { colors } from "@/constants/theme";

export default function AuthorityLayout() {
  return (
    <RoleGate allow={["supervisor", "reviewer", "admin"]}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.brandDark },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="intelligence" options={{ title: "Intelligence" }} />
        <Stack.Screen name="districts" options={{ title: "Districts" }} />
        <Stack.Screen name="coverage" options={{ title: "Coverage" }} />
        <Stack.Screen name="lights" options={{ title: "Lights board" }} />
        <Stack.Screen name="exports" options={{ title: "Exports" }} />
        <Stack.Screen name="quality" options={{ title: "Quality" }} />
        <Stack.Screen name="audit" options={{ title: "Audit" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
        <Stack.Screen name="patrol" options={{ title: "Patrol board" }} />
      </Stack>
    </RoleGate>
  );
}

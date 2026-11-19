import { Stack } from "expo-router";
import { colors } from "@/constants/theme";

export default function CitizenLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.brand },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="incident" options={{ title: "Incident report" }} />
      <Stack.Screen name="streetlight" options={{ title: "Streetlight report" }} />
      <Stack.Screen name="my-reports" options={{ title: "My reports" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="profile" options={{ title: "Profile" }} />
      <Stack.Screen name="resources" options={{ title: "Resources" }} />
      <Stack.Screen name="community" options={{ title: "Community" }} />
      <Stack.Screen name="about" options={{ title: "About" }} />
      <Stack.Screen name="emergency" options={{ title: "Emergency" }} />
      <Stack.Screen name="demo/citizen" options={{ title: "Citizen demo" }} />
      <Stack.Screen name="demo/authority" options={{ title: "Authority demo" }} />
    </Stack>
  );
}

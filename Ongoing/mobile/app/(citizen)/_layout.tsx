import { Stack, usePathname } from "expo-router";
import { View, StyleSheet } from "react-native";
import { colors } from "@/constants/theme";
import { RiskAlertDock } from "@/components/RiskAlertDock";
import { RoleGate } from "@/components/RoleGate";

function isCitizenTabPath(pathname: string) {
  // Tab screens already embed the dock in the tab bar.
  if (pathname.includes("/incident") || pathname.includes("/streetlight")) return false;
  if (pathname.includes("/my-reports") || pathname.includes("/notifications")) return false;
  if (pathname.includes("/resources") || pathname.includes("/community") || pathname.includes("/about")) return false;
  if (pathname.includes("/emergency") || pathname.includes("/demo/")) return false;
  // Stack profile (non-tab) still gets floating dock; tab profile does not.
  if (pathname.endsWith("/profile") && !pathname.includes("(tabs)")) return false;
  // Default: treat as tab route — no floating duplicate.
  return true;
}

export default function CitizenLayout() {
  const pathname = usePathname();
  const showFloatingDock = !isCitizenTabPath(pathname);

  return (
    <RoleGate allow={["public", "admin"]}>
      <View style={styles.root}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.brandDark },
            headerTintColor: "#fff",
            headerTitleStyle: { fontWeight: "700" },
            contentStyle: { backgroundColor: colors.bg },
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
        {showFloatingDock ? <RiskAlertDock /> : null}
      </View>
    </RoleGate>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});

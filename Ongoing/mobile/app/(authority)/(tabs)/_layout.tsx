import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import { colors } from "@/constants/theme";

function TabBarIcon(props: { name: React.ComponentProps<typeof FontAwesome>["name"]; color: string }) {
  return <FontAwesome size={22} style={{ marginBottom: -2 }} {...props} />;
}

export default function AuthorityTabs() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: "#9CA3AF",
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Authority",
          tabBarLabel: "Overview",
          tabBarIcon: ({ color }) => <TabBarIcon name="dashboard" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="incidents"
        options={{
          title: "Incidents",
          tabBarIcon: ({ color }) => <TabBarIcon name="exclamation-triangle" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "SOS Alerts",
          tabBarLabel: "Alerts",
          tabBarIcon: ({ color }) => <TabBarIcon name="bell" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "Ops Map",
          tabBarLabel: "Map",
          tabBarIcon: ({ color }) => <TabBarIcon name="map" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ color }) => <TabBarIcon name="bars" color={String(color)} />,
        }}
      />
    </Tabs>
  );
}

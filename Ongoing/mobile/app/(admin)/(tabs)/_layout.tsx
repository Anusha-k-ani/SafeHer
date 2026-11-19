import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import { colors } from "@/constants/theme";

function TabBarIcon(props: { name: React.ComponentProps<typeof FontAwesome>["name"]; color: string }) {
  return <FontAwesome size={22} style={{ marginBottom: -2 }} {...props} />;
}

export default function AdminTabs() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        headerStyle: { backgroundColor: colors.brandDark },
        headerTintColor: "#fff",
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Admin",
          tabBarLabel: "Dashboard",
          tabBarIcon: ({ color }) => <TabBarIcon name="line-chart" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="hotspots"
        options={{
          title: "Hotspots",
          tabBarIcon: ({ color }) => <TabBarIcon name="fire" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: "Analysis map",
          tabBarLabel: "Map",
          tabBarIcon: ({ color }) => <TabBarIcon name="map" color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: "Analytics",
          tabBarIcon: ({ color }) => <TabBarIcon name="bar-chart" color={String(color)} />,
        }}
      />
    </Tabs>
  );
}

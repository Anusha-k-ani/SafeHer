import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import { RoleGate } from "@/components/RoleGate";
import { colors } from "@/constants/theme";

function TabBarIcon(props: { name: React.ComponentProps<typeof FontAwesome>["name"]; color: string }) {
  return <FontAwesome size={22} style={{ marginBottom: -2 }} {...props} />;
}

export default function CitizenTabs() {
  return (
    <RoleGate allow={["public", "admin"]}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: "#9CA3AF",
          headerStyle: { backgroundColor: colors.brand },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "SurakshaSetu",
            tabBarLabel: "Home",
            tabBarIcon: ({ color }) => <TabBarIcon name="home" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="report"
          options={{
            title: "Report",
            tabBarIcon: ({ color }) => <TabBarIcon name="exclamation-circle" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="map"
          options={{
            title: "Safety Map",
            tabBarLabel: "Map",
            tabBarIcon: ({ color }) => <TabBarIcon name="map" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="sos"
          options={{
            title: "Risk Alert",
            tabBarLabel: "SOS",
            tabBarIcon: ({ color }) => <TabBarIcon name="phone" color={String(color)} />,
            headerStyle: { backgroundColor: colors.danger },
            tabBarActiveTintColor: colors.danger,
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
    </RoleGate>
  );
}

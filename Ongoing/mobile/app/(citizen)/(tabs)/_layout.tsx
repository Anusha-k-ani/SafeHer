import FontAwesome from "@expo/vector-icons/FontAwesome";
import { BottomTabBar, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { RoleGate } from "@/components/RoleGate";
import { RiskAlertDock } from "@/components/RiskAlertDock";
import { colors } from "@/constants/theme";

function TabBarIcon(props: { name: React.ComponentProps<typeof FontAwesome>["name"]; color: string }) {
  return <FontAwesome size={22} style={{ marginBottom: -2 }} {...props} />;
}

function CitizenTabBar(props: BottomTabBarProps) {
  return (
    <View>
      <RiskAlertDock embedded />
      <BottomTabBar {...props} />
    </View>
  );
}

export default function CitizenTabs() {
  return (
    <RoleGate allow={["public", "admin"]}>
      <Tabs
        tabBar={(props) => <CitizenTabBar {...props} />}
        screenOptions={{
          tabBarActiveTintColor: colors.brand,
          tabBarInactiveTintColor: "#94A3B8",
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600", marginBottom: 2 },
          tabBarStyle: {
            backgroundColor: "#fff",
            borderTopColor: colors.border,
            height: 58,
            paddingTop: 4,
          },
          headerStyle: { backgroundColor: "#fff" },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "700", fontSize: 17 },
          headerTitleAlign: "center",
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            headerShown: false,
            tabBarLabel: "Home",
            tabBarIcon: ({ color }) => <TabBarIcon name="home" color={String(color)} />,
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
          name="report"
          options={{
            title: "Report",
            headerShown: false,
            tabBarIcon: ({ color }) => <TabBarIcon name="exclamation-circle" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="alerts"
          options={{
            title: "Risk Alerts",
            tabBarLabel: "Alerts",
            headerShown: false,
            tabBarIcon: ({ color }) => <TabBarIcon name="bell" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            headerShown: false,
            tabBarIcon: ({ color }) => <TabBarIcon name="user" color={String(color)} />,
          }}
        />
        {/* Legacy routes kept for deep links; hidden from tab bar */}
        <Tabs.Screen name="sos" options={{ href: null }} />
        <Tabs.Screen name="more" options={{ href: null }} />
      </Tabs>
    </RoleGate>
  );
}

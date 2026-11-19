import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function MoreScreen() {
  const { user, logout } = useAuth();

  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>More</Title>
          <Muted>
            {user?.name} · {user?.role}
          </Muted>
          <Button label="Profile" onPress={() => router.push("/(citizen)/profile")} />
          <Button label="Notifications" variant="ghost" onPress={() => router.push("/(citizen)/notifications")} />
          <Button label="My reports" variant="ghost" onPress={() => router.push("/(citizen)/my-reports")} />
          <Button label="Resources" variant="ghost" onPress={() => router.push("/(citizen)/resources")} />
          <Button label="Community" variant="ghost" onPress={() => router.push("/(citizen)/community")} />
          <Button label="Emergency helplines" variant="ghost" onPress={() => router.push("/(citizen)/emergency")} />
          <Button label="About" variant="ghost" onPress={() => router.push("/(citizen)/about")} />
          <Button label="Citizen demo" variant="ghost" onPress={() => router.push("/(citizen)/demo/citizen")} />
          <Button
            label="Sign out"
            variant="danger"
            onPress={async () => {
              await logout();
              router.replace("/");
            }}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

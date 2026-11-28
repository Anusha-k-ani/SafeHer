import { ScrollView } from "react-native";
import { router } from "expo-router";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function AuthorityMore() {
  const { user, logout } = useAuth();
  return (
    <Screen>
      <ScrollView>
        <Card>
          <Title>Operations</Title>
          <Muted>
            {user?.name} · {user?.role}
          </Muted>
          <Button label="Lights board" onPress={() => router.push("/(authority)/lights")} />
          <Button label="Patrol board" variant="ghost" onPress={() => router.push("/(authority)/patrol")} />
          <Button label="Intelligence" variant="ghost" onPress={() => router.push("/(authority)/intelligence")} />
          <Button label="Districts" variant="ghost" onPress={() => router.push("/(authority)/districts")} />
          <Button label="Coverage" variant="ghost" onPress={() => router.push("/(authority)/coverage")} />
          <Button label="Exports" variant="ghost" onPress={() => router.push("/(authority)/exports")} />
          <Button label="Quality" variant="ghost" onPress={() => router.push("/(authority)/quality")} />
          <Button label="Audit" variant="ghost" onPress={() => router.push("/(authority)/audit")} />
          <Button label="Settings" variant="ghost" onPress={() => router.push("/(authority)/settings")} />
          {user?.role === "admin" ? (
            <Button label="Admin analytics" variant="secondary" onPress={() => router.push("/(admin)/(tabs)")} />
          ) : null}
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

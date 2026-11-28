import { router } from "expo-router";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { isApiConfigured } from "@/lib/api";

export default function AuthoritySettings() {
  const { user, logout } = useAuth();
  return (
    <Screen>
      <Card>
        <Title>Settings</Title>
        <Muted>
          Signed in as {user?.name} ({user?.role})
        </Muted>
        <Muted>{isApiConfigured() ? "Connected to SurakshaSetu" : "Not connected to SurakshaSetu"}</Muted>
        <Button
          label="Sign out"
          variant="danger"
          onPress={async () => {
            await logout();
            router.replace("/");
          }}
        />
      </Card>
    </Screen>
  );
}

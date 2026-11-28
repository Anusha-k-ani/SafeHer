import { router } from "expo-router";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function WebAdminOnlyScreen() {
  const { user, logout } = useAuth();

  return (
    <Screen>
      <Card>
        <Title>Web console only</Title>
        <Muted>
          {user?.name ? `Signed in as ${user.name} (${user.role}). ` : ""}
          Supervisor, reviewer, municipal, and admin workflows are available on the SurakshaSetu website—not in this
          mobile app.
        </Muted>
        <Muted>Open the web app in a browser to manage incidents, patrol boards, and analytics.</Muted>
        <Button label="Sign out" onPress={() => void logout().then(() => router.replace("/"))} />
        <Button label="Back to sign-in" variant="ghost" onPress={() => void logout().then(() => router.replace("/"))} />
      </Card>
    </Screen>
  );
}
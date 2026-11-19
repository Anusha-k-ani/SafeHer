import { router } from "expo-router";
import { Button, Card, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  return (
    <Screen>
      <Card>
        <Title>{user?.name || "Profile"}</Title>
        <Muted>Username: {user?.username}</Muted>
        <Muted>Role: {user?.role}</Muted>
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

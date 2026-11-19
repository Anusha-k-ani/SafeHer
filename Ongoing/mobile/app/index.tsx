import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth";
import { homeFor } from "@/lib/types";
import { Button, Card, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { router } from "expo-router";

export default function BootstrapScreen() {
  const { user, loading, configured } = useAuth();

  if (loading) return <LoadingBlock />;

  if (!configured) {
    return (
      <Screen>
        <Card>
          <Title>API not configured</Title>
          <Muted>
            Set EXPO_PUBLIC_API_BASE_URL in Ongoing/mobile/.env to your Suraksha web app URL (for example
            http://192.168.1.10:3000), then restart Expo.
          </Muted>
        </Card>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen>
        <Card>
          <Title>SurakshaSetu</Title>
          <Muted>Safe Spaces. Stronger Communities.</Muted>
          <Button label="Sign in" onPress={() => router.push("/(auth)/login")} />
          <Button label="Create account" variant="ghost" onPress={() => router.push("/(auth)/signup")} />
          <Button label="Citizen demo" variant="secondary" onPress={() => router.push("/(citizen)/demo/citizen")} />
          <Button label="Authority demo" variant="ghost" onPress={() => router.push("/(citizen)/demo/authority")} />
        </Card>
      </Screen>
    );
  }

  return <Redirect href={homeFor(user.role) as any} />;
}

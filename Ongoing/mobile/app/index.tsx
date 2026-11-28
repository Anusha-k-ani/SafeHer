import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { homeFor } from "@/lib/types";
import { Button, Card, ErrorText, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { colors, radii } from "@/constants/theme";

const DEMO_PASSWORD = "suraksha-demo";

export default function BootstrapScreen() {
  const { user, loading, configured, login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function demoLogin(username: string, kind: "user" | "authority") {
    setError("");
    setBusy(true);
    try {
      const home = await login(username, DEMO_PASSWORD, kind);
      router.replace(home as any);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Demo sign-in failed");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingBlock />;

  if (!configured) {
    return (
      <Screen>
        <Card>
          <Title>Connection needed</Title>
          <Muted>
            SurakshaSetu cannot reach the server yet. Ask your organiser to set the app server address, then restart the
            app.
          </Muted>
        </Card>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen style={{ padding: 0 }}>
        <View style={styles.hero}>
          <View style={styles.blob} />
          <Animated.Text entering={FadeInUp.duration(650)} style={styles.eyebrow}>
            SurakshaSetu
          </Animated.Text>
          <Animated.Text entering={FadeInUp.delay(80).duration(700)} style={styles.heroTitle}>
            Every Street Deserves to Feel Safe.
          </Animated.Text>
          <Animated.Text entering={FadeInUp.delay(140).duration(700)} style={styles.heroBody}>
            Safe Spaces. Stronger Communities. Use the same account on phone and web.
          </Animated.Text>
        </View>
        <Animated.View entering={FadeInDown.delay(180).duration(650)} style={styles.body}>
          <Card>
            <Title>Sign in</Title>
            <Muted>Use the same demo usernames as the website.</Muted>
            <ErrorText>{error}</ErrorText>
            <Button label="Sign in" onPress={() => router.push("/(auth)/login")} loading={busy} />
            <Button label="Create account" variant="ghost" onPress={() => router.push("/(auth)/signup")} />
            <View style={styles.demoRow}>
              <Pressable style={styles.demoBtn} disabled={busy} onPress={() => void demoLogin("anu", "user")}>
                <Text style={styles.demoText}>Demo: anu</Text>
              </Pressable>
              <Pressable style={styles.demoBtn} disabled={busy} onPress={() => void demoLogin("citizen", "user")}>
                <Text style={styles.demoText}>Demo: citizen</Text>
              </Pressable>
              <Pressable style={styles.demoBtn} disabled={busy} onPress={() => void demoLogin("reviewer", "authority")}>
                <Text style={styles.demoText}>Demo: reviewer</Text>
              </Pressable>
            </View>
            <Muted>Password for all local demos: suraksha-demo</Muted>
          </Card>
        </Animated.View>
      </Screen>
    );
  }

  return <Redirect href={homeFor(user.role) as any} />;
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.brandDark,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 34,
    overflow: "hidden",
  },
  blob: {
    position: "absolute",
    right: -40,
    top: -30,
    width: 180,
    height: 180,
    borderRadius: 999,
    backgroundColor: "rgba(45,212,191,0.16)",
  },
  eyebrow: {
    color: colors.accentSoft,
    fontWeight: "700",
    fontSize: 13,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  heroTitle: {
    marginTop: 12,
    color: "#fff",
    fontSize: 32,
    fontWeight: "800",
    lineHeight: 38,
    letterSpacing: -0.6,
  },
  heroBody: {
    marginTop: 12,
    color: "rgba(255,255,255,0.74)",
    fontSize: 15,
    lineHeight: 22,
  },
  body: {
    padding: 16,
    marginTop: -12,
  },
  demoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  demoBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.full,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#fff",
  },
  demoText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.brandDark,
  },
});

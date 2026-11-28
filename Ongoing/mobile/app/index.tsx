import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { homeFor } from "@/lib/types";
import { Button, Card, ErrorText, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { colors, radii } from "@/constants/theme";

const STEPS = [
  {
    n: "01",
    title: "Report without an account",
    body: "File a concern anonymously. No email or phone number is required to use SurakshaSetu as a citizen.",
  },
  {
    n: "02",
    title: "Authorities respond",
    body: "Officers see pending reports and emergency alerts, then update status in-app.",
  },
  {
    n: "03",
    title: "Honest safety insight",
    body: "Hotspots come from verified reports. A place with no reports is not marked safe.",
  },
];

export default function HomeScreen() {
  const { user, loading, configured, continueAsGuest } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function startAnonymous() {
    setError("");
    setBusy(true);
    try {
      const home = await continueAsGuest();
      router.replace(home as any);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not continue anonymously");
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

  if (user) {
    return <Redirect href={homeFor(user.role) as any} />;
  }

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.blob} />
          <Animated.Text entering={FadeInUp.duration(650)} style={styles.brand}>
            SurakshaSetu
          </Animated.Text>
          <Animated.Text entering={FadeInUp.delay(70).duration(700)} style={styles.eyebrow}>
            Safe Spaces · Stronger Communities
          </Animated.Text>
          <Animated.Text entering={FadeInUp.delay(120).duration(700)} style={styles.heroTitle}>
            Every street deserves to feel safe.
          </Animated.Text>
          <Animated.Text entering={FadeInUp.delay(180).duration(700)} style={styles.heroBody}>
            No account needed. Continue anonymously — abuse protection uses your network connection rate limits, not a login.
          </Animated.Text>
          <Animated.View entering={FadeInDown.delay(220).duration(650)} style={styles.heroActions}>
            <ErrorText>{error}</ErrorText>
            <Button label="Continue anonymously" onPress={() => void startAnonymous()} loading={busy} />
            <Button label="Patrol / officer sign in" variant="secondary" onPress={() => router.push("/(auth)/login")} />
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(260).duration(650)} style={styles.section}>
          <Card>
            <Text style={styles.sectionEyebrow}>Always within reach</Text>
            <Title>Emergency help</Title>
            <Muted>
              Call 112 for immediate danger. After you continue anonymously, you can also create an in-app emergency
              report. SurakshaSetu does not call 112 for you.
            </Muted>
            <Pressable style={styles.call112} onPress={() => void Linking.openURL("tel:112")}>
              <Text style={styles.call112Text}>Call 112</Text>
            </Pressable>
          </Card>
        </Animated.View>

        <View style={styles.section}>
          <Text style={styles.sectionEyebrow}>Workflow</Text>
          <Text style={styles.sectionTitle}>How SurakshaSetu works</Text>
          {STEPS.map((step) => (
            <Card key={step.n}>
              <Text style={styles.stepN}>{step.n}</Text>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Muted>{step.body}</Muted>
            </Card>
          ))}
        </View>

        <View style={[styles.section, styles.footer]}>
          <Muted>Accounts are optional. Create one only if you want the same reports on another device.</Muted>
          <Pressable onPress={() => router.push("/(auth)/signup")}>
            <Text style={styles.link}>Optional: create an account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 36 },
  hero: {
    backgroundColor: colors.brandDark,
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 36,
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
  brand: {
    color: "#fff",
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -0.8,
  },
  eyebrow: {
    marginTop: 10,
    color: colors.accentSoft,
    fontWeight: "700",
    fontSize: 12,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  heroTitle: {
    marginTop: 14,
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  heroBody: {
    marginTop: 12,
    color: "rgba(255,255,255,0.74)",
    fontSize: 15,
    lineHeight: 22,
  },
  heroActions: {
    marginTop: 22,
    gap: 10,
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
  },
  sectionEyebrow: {
    color: colors.accent,
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  stepN: {
    color: colors.accent,
    fontWeight: "800",
    fontSize: 18,
  },
  stepTitle: {
    marginTop: 4,
    color: colors.text,
    fontWeight: "800",
    fontSize: 17,
  },
  call112: {
    marginTop: 12,
    alignSelf: "flex-start",
    backgroundColor: colors.danger,
    borderRadius: radii.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  call112Text: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
  },
  footer: {
    paddingBottom: 8,
  },
  link: {
    marginTop: 8,
    color: colors.brand,
    fontWeight: "700",
    fontSize: 14,
  },
});

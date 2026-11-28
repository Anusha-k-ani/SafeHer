import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Button, Card, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { colors, radii } from "@/constants/theme";

const DEMO_PASSWORD = "suraksha-demo";

export default function LoginScreen() {
  const { login } = useAuth();
  const [kind, setKind] = useState<"user" | "authority">("authority");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn(user: string, pass: string, loginKind: "user" | "authority") {
    setError("");
    setLoading(true);
    setKind(loginKind);
    setEmail(user);
    setPassword(pass);
    try {
      const home = await login(user.trim(), pass, loginKind);
      router.replace(home as any);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={styles.hero}>
          <View style={styles.blob} />
          <Text style={styles.eyebrow}>SurakshaSetu</Text>
          <Text style={styles.heroTitle}>Safe Spaces. Stronger Communities.</Text>
        </View>
        <Animated.View entering={FadeInDown.duration(550)} style={styles.body}>
          <Card>
            <Title>{kind === "user" ? "Citizen login (optional)" : "Patrol / officer login"}</Title>
            <Muted>
              {kind === "user"
                ? "Citizens can use the app anonymously from Home. Sign in only if you already have an account."
                : "Patrol and other authority accounts for the mobile/web console."}
            </Muted>
            <View style={styles.toggle}>
              {(["user", "authority"] as const).map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setKind(item)}
                  style={[styles.toggleBtn, kind === item && styles.toggleActive]}
                >
                  <Text style={[styles.toggleText, kind === item && styles.toggleTextActive]}>
                    {item === "user" ? "Citizen" : "Patrol"}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Field
              label="Email or demo username"
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              placeholder={kind === "user" ? "anu" : "reviewer"}
              value={email}
              onChangeText={setEmail}
            />
            <Field
              label="Password"
              secureTextEntry
              autoComplete="password"
              placeholder={DEMO_PASSWORD}
              value={password}
              onChangeText={setPassword}
            />
            <ErrorText>{error}</ErrorText>
            <Button label="Sign in" onPress={() => void signIn(email, password, kind)} loading={loading} />
            <View style={styles.demoRow}>
              <Pressable style={styles.demoBtn} onPress={() => void signIn("anu", DEMO_PASSWORD, "user")} disabled={loading}>
                <Text style={styles.demoText}>Demo: anu</Text>
              </Pressable>
              <Pressable style={styles.demoBtn} onPress={() => void signIn("citizen", DEMO_PASSWORD, "user")} disabled={loading}>
                <Text style={styles.demoText}>Demo: citizen</Text>
              </Pressable>
              <Pressable style={styles.demoBtn} onPress={() => void signIn("patrol", DEMO_PASSWORD, "authority")} disabled={loading}>
                <Text style={styles.demoText}>Demo: patrol</Text>
              </Pressable>
            </View>
            <Muted>Local demo password is suraksha-demo.</Muted>
            <Muted>
              Prefer anonymity? <Link href="/" style={styles.link}>Continue without an account</Link>
            </Muted>
            {kind === "user" ? (
              <Muted>
                Optional account: <Link href="/(auth)/signup" style={styles.link}>Sign up</Link>
              </Muted>
            ) : null}
          </Card>
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.brandDark,
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 28,
    overflow: "hidden",
  },
  blob: {
    position: "absolute",
    right: -30,
    top: -20,
    width: 150,
    height: 150,
    borderRadius: 999,
    backgroundColor: "rgba(45,212,191,0.16)",
  },
  eyebrow: {
    color: colors.accentSoft,
    fontWeight: "800",
    fontSize: 14,
    letterSpacing: 0.8,
  },
  heroTitle: {
    marginTop: 10,
    color: "#fff",
    fontSize: 26,
    fontWeight: "800",
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  body: {
    padding: 16,
    marginTop: -10,
  },
  toggle: {
    flexDirection: "row",
    backgroundColor: "#EEF2F6",
    borderRadius: 12,
    padding: 4,
    marginVertical: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  toggleActive: {
    backgroundColor: colors.brand,
  },
  toggleText: {
    fontWeight: "700",
    color: colors.brandDark,
  },
  toggleTextActive: {
    color: "#fff",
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#fff",
  },
  demoText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.brandDark,
  },
  link: {
    color: colors.brand,
    fontWeight: "700",
  },
});

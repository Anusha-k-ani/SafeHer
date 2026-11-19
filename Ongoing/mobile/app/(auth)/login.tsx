import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { Button, Card, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { colors } from "@/constants/theme";

export default function LoginScreen() {
  const { login } = useAuth();
  const [kind, setKind] = useState<"user" | "authority">("user");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError("");
    setLoading(true);
    try {
      const home = await login(email.trim(), password, kind);
      router.replace(home as any);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Title>SurakshaSetu</Title>
        <Muted>Safe Spaces. Stronger Communities.</Muted>
        <View style={styles.toggle}>
          {(["user", "authority"] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => setKind(item)}
              style={[styles.toggleBtn, kind === item && styles.toggleActive]}
            >
              <Text style={[styles.toggleText, kind === item && styles.toggleTextActive]}>
                {item === "user" ? "User" : "Authority"}
              </Text>
            </Pressable>
          ))}
        </View>
        <Field
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
        <Field
          label="Password"
          secureTextEntry
          autoComplete="password"
          value={password}
          onChangeText={setPassword}
        />
        <ErrorText>{error}</ErrorText>
        <Button label="Sign in" onPress={onSubmit} loading={loading} />
        {kind === "user" ? (
          <Muted>
            No account? <Link href="/(auth)/signup" style={styles.link}>Sign up</Link>
          </Muted>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
  link: {
    color: colors.brand,
    fontWeight: "700",
  },
});

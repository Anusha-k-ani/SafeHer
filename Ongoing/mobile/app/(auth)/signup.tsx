import { useState } from "react";
import { Link, router } from "expo-router";
import { StyleSheet } from "react-native";
import { Button, Card, ErrorText, Field, Muted, Screen, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { colors } from "@/constants/theme";

export default function SignupScreen() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    setError("");
    setNotice("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const result = await register({
        email: email.trim(),
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        password,
      });
      if (result.needsConfirmation) {
        setNotice("Account created. Confirm your email, then sign in.");
        return;
      }
      router.replace((result.home || "/(citizen)/(tabs)") as any);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <Card>
        <Title>Create citizen account</Title>
        <Muted>Authority accounts are assigned by administrators.</Muted>
        <Muted>For a quick expo demo without signup, Sign in as citizen / suraksha-demo.</Muted>
        <Field label="Display name" value={displayName} onChangeText={setDisplayName} />
        <Field
          label="Username"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
          placeholder="3–24 lowercase letters/numbers/_ "
        />
        <Field
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <Field label="Password (min 8)" secureTextEntry value={password} onChangeText={setPassword} />
        <ErrorText>{error}</ErrorText>
        {notice ? <Muted>{notice}</Muted> : null}
        <Button label="Create account" onPress={onSubmit} loading={loading} />
        <Muted>
          Already registered? <Link href="/(auth)/login" style={styles.link}>Sign in</Link>
        </Muted>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { color: colors.brand, fontWeight: "700" },
});

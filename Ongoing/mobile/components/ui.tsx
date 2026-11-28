import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { colors, radii, shadow, spacing } from "@/constants/theme";

export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Title({ children }: { children: React.ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Subtitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <Text style={styles.muted}>{children}</Text>;
}

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

export function Button({
  label,
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
}: {
  label?: string;
  title?: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  loading?: boolean;
}) {
  const text = label || title || "Continue";
  const bg =
    variant === "primary"
      ? colors.brand
      : variant === "danger"
        ? colors.danger
        : variant === "secondary"
          ? colors.brandDark
          : "transparent";
  const color = variant === "ghost" ? colors.brand : colors.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: disabled || loading ? 0.5 : pressed ? 0.88 : 1 },
        pressed && { transform: [{ scale: 0.985 }] },
        variant === "ghost" && { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
        variant === "primary" && styles.buttonPrimaryShadow,
      ]}
    >
      {loading ? <ActivityIndicator color={color} /> : <Text style={[styles.buttonText, { color }]}>{text}</Text>}
    </Pressable>
  );
}

export function Field({
  label,
  ...props
}: { label?: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[styles.input, props.style]}
      />
    </View>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Loading({ label }: { label?: string } = {}) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.brand} size="large" />
      {label ? <Muted>{label}</Muted> : null}
    </View>
  );
}

export function Badge({ text, tone = "muted" }: { text: string; tone?: "muted" | "ok" | "warn" | "danger" }) {
  const mapped = tone === "danger" ? "bad" : tone === "muted" ? "neutral" : tone;
  return <Pill label={text} tone={mapped} />;
}

export function RowLink({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { opacity: pressed ? 0.85 : 1 }]}>
      <Text style={styles.subtitle}>{title}</Text>
      {subtitle ? <Muted>{subtitle}</Muted> : null}
    </Pressable>
  );
}

export function Pill({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "ok" | "warn" | "bad" }) {
  const bg =
    tone === "ok" ? "#D1FAE5" : tone === "warn" ? "#FEF3C7" : tone === "bad" ? "#FEE2E2" : "#E2E8F0";
  const color =
    tone === "ok" ? "#065F46" : tone === "warn" ? "#92400E" : tone === "bad" ? "#991B1B" : "#334155";
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <Card>
      <Text style={styles.title}>{title}</Text>
      {body ? <Muted>{body}</Muted> : null}
    </Card>
  );
}

export function LoadingBlock({ label }: { label?: string } = {}) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.brand} size="large" />
      {label ? <Muted>{label}</Muted> : null}
    </View>
  );
}

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card style={styles.stat}>
      <Muted>{label}</Muted>
      <Text style={styles.statValue}>{value}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderColor: "rgba(213,222,232,0.9)",
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.text,
    marginBottom: spacing.sm,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.xs,
  },
  muted: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 21,
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.sm,
    fontSize: 14,
  },
  button: {
    height: 50,
    borderRadius: radii.full,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    marginTop: spacing.sm,
  },
  buttonPrimaryShadow: {
    shadowColor: colors.brand,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonText: {
    fontWeight: "700",
    fontSize: 15,
  },
  field: {
    marginBottom: spacing.md,
  },
  label: {
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    backgroundColor: colors.white,
    color: colors.text,
  },
  pill: {
    alignSelf: "flex-start",
    borderRadius: radii.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    backgroundColor: colors.bg,
  },
  stat: {
    flex: 1,
    minWidth: "45%",
  },
  statValue: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.text,
    marginTop: 4,
    letterSpacing: -0.4,
  },
});

import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Screen } from "@/components/ui";
import { RISK_DOCK_CLEARANCE } from "@/components/RiskAlertDock";
import { useAuth } from "@/lib/auth";
import { colors, radii } from "@/constants/theme";

const LINKS: { label: string; href: string; icon: keyof typeof FontAwesome.glyphMap }[] = [
  { label: "Notifications", href: "/(citizen)/notifications", icon: "bell" },
  { label: "My reports", href: "/(citizen)/my-reports", icon: "file-text" },
  { label: "Emergency / SOS", href: "/(citizen)/emergency", icon: "phone" },
  { label: "Resources", href: "/(citizen)/resources", icon: "book" },
  { label: "Community", href: "/(citizen)/community", icon: "users" },
  { label: "About", href: "/(citizen)/about", icon: "info-circle" },
];

export default function ProfileTab() {
  const { user, logout } = useAuth();
  const isGuest = Boolean(user?.guest || user?.id?.startsWith("u-anon-"));
  const initial = (isGuest ? "A" : (user?.name || "C")[0] || "C").toUpperCase();

  return (
    <Screen style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{isGuest ? "Anonymous" : user?.name || "Citizen"}</Text>
            <Text style={styles.meta}>
              {isGuest ? "Using the app without an account" : `@${user?.username} · ${user?.role}`}
            </Text>
          </View>
        </View>

        <View style={styles.group}>
          {LINKS.map((item, i) => (
            <Pressable
              key={item.href}
              onPress={() => router.push(item.href as any)}
              style={({ pressed }) => [
                styles.row,
                i < LINKS.length - 1 && styles.rowBorder,
                pressed && { backgroundColor: "#F8FAFC" },
              ]}
            >
              <View style={styles.iconWrap}>
                <FontAwesome name={item.icon} size={15} color={colors.brand} />
              </View>
              <Text style={styles.rowLabel}>{item.label}</Text>
              <FontAwesome name="chevron-right" size={11} color={colors.muted} />
            </Pressable>
          ))}
        </View>

        {isGuest ? (
          <Pressable style={styles.optionalAccount} onPress={() => router.push("/(auth)/signup")}>
            <Text style={styles.optionalAccountText}>Optional: create an account to keep reports across devices</Text>
          </Pressable>
        ) : null}

        <Pressable
          style={styles.signOut}
          onPress={async () => {
            await logout();
            router.replace("/");
          }}
        >
          <Text style={styles.signOutText}>{isGuest ? "Leave anonymous session" : "Sign out"}</Text>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, letterSpacing: -0.5 },
  profile: {
    marginHorizontal: 16,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandDark,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontWeight: "800", fontSize: 18 },
  name: { fontSize: 17, fontWeight: "800", color: colors.text },
  meta: { marginTop: 2, color: colors.muted, fontSize: 13 },
  group: {
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(79,70,229,0.1)",
  },
  rowLabel: { flex: 1, fontWeight: "600", color: colors.text, fontSize: 15 },
  optionalAccount: {
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionalAccountText: {
    color: colors.brand,
    fontWeight: "700",
    fontSize: 13,
    lineHeight: 18,
  },
  signOut: {
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: radii.lg,
    backgroundColor: "#FEE2E2",
    paddingVertical: 14,
    alignItems: "center",
  },
  signOutText: { color: colors.danger, fontWeight: "800" },
});

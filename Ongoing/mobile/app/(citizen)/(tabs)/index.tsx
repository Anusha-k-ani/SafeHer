import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { LoadingBlock, Muted, Pill, Screen } from "@/components/ui";
import { ActionTile } from "@/components/ActionTile";
import { RISK_DOCK_CLEARANCE } from "@/components/RiskAlertDock";
import { useAuth } from "@/lib/auth";
import { citizenRealtimeSpecs, useRealtimeOrPoll } from "@/lib/realtime";
import { fetchInbox, fetchReports } from "@/lib/suraksha";
import { formatLocation, type IncidentReport, type Notice } from "@/lib/types";
import { colors, radii, shadow } from "@/constants/theme";

export default function CitizenHome() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    setError("");
    if (!quiet) setRefreshing(true);
    try {
      const [reportsRes, inboxRes] = await Promise.all([fetchReports(), fetchInbox()]);
      setReports(reportsRes.reports.slice(0, 4));
      setNotices(inboxRes.notices.slice(0, 4));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load home");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useRealtimeOrPoll(user?.id ? citizenRealtimeSpecs(user.id) : [], () => void load(true));

  if (loading) return <LoadingBlock />;

  const firstName = (user?.name || "there").split(" ")[0];

  return (
    <Screen style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE + 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>SurakshaSetu</Text>
            <Text style={styles.hello}>Hi, {firstName}</Text>
            <Text style={styles.sub}>Stay informed. Report concerns. Get help when you need it.</Text>
          </View>
          <Pressable style={styles.avatar} onPress={() => router.push("/(citizen)/(tabs)/profile")} accessibilityLabel="Open profile">
            <Text style={styles.avatarText}>{(firstName[0] || "A").toUpperCase()}</Text>
          </Pressable>
        </View>

        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{reports.length}</Text>
            <Text style={styles.statLabel}>Recent reports</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{notices.length}</Text>
            <Text style={styles.statLabel}>Notifications</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>Quick actions</Text>
        <View style={styles.list}>
          <ActionTile
            index={0}
            title="Report incident"
            body="File a safety concern with location"
            image={require("../../../assets/brand/actions/report.jpg")}
            accent="#0F766E"
            onPress={() => router.push("/(citizen)/incident")}
          />
          <ActionTile
            index={1}
            title="Safety map"
            body="See reported concentrations nearby"
            image={require("../../../assets/brand/actions/map.jpg")}
            accent="#0369A1"
            onPress={() => router.push("/(citizen)/(tabs)/map")}
          />
          <ActionTile
            index={2}
            title="Risk Alerts"
            body="See safety alerts for areas with verified reports"
            image={require("../../../assets/brand/actions/alert.jpg")}
            accent="#B42318"
            onPress={() => router.push("/(citizen)/(tabs)/alerts")}
          />
          <ActionTile
            index={3}
            title="Emergency SOS"
            body="Call 112 or create an in-app emergency report"
            image={require("../../../assets/brand/actions/reports.jpg")}
            accent="#7F1D1D"
            onPress={() => router.push("/(citizen)/emergency")}
          />
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionLabelInline}>Recent reports</Text>
          <Pressable onPress={() => router.push("/(citizen)/my-reports")} hitSlop={8}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>
        {error ? <Muted>{error}</Muted> : null}
        <View style={styles.group}>
          {!reports.length ? (
            <Pressable style={styles.emptyRow} onPress={() => router.push("/(citizen)/incident")}>
              <FontAwesome name="plus-circle" size={18} color={colors.brand} />
              <Text style={styles.emptyText}>No reports yet — file one</Text>
            </Pressable>
          ) : (
            reports.map((row, i) => (
              <View key={row.id} style={[styles.row, i < reports.length - 1 && styles.rowBorder]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowTitle}>{row.category}</Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>
                    {row.id} · {formatLocation(row.location)}
                  </Text>
                </View>
                <Pill
                  label={row.status}
                  tone={row.status === "verified" ? "ok" : row.status === "flagged" ? "bad" : "warn"}
                />
              </View>
            ))
          )}
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionLabelInline}>Notifications</Text>
          <Pressable onPress={() => router.push("/(citizen)/notifications")} hitSlop={8}>
            <Text style={styles.seeAll}>Inbox</Text>
          </Pressable>
        </View>
        <View style={styles.group}>
          {!notices.length ? (
            <View style={styles.emptyRow}>
              <Text style={styles.emptyText}>No notifications yet</Text>
            </View>
          ) : (
            notices.map((note, i) => (
              <View key={note.id} style={[styles.row, i < notices.length - 1 && styles.rowBorder]}>
                <View style={styles.dot} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.rowTitle}>{note.title}</Text>
                  <Text style={styles.rowMeta} numberOfLines={2}>
                    {note.body}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    padding: 0,
    backgroundColor: "#F3F7FA",
  },
  headerCard: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 12,
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: colors.brandDark,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...shadow.card,
  },
  kicker: {
    color: "#5EEAD4",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  hello: {
    marginTop: 4,
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.4,
  },
  sub: {
    marginTop: 4,
    fontSize: 13,
    color: "rgba(255,255,255,0.72)",
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(45,212,191,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 17,
  },
  stats: {
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    paddingVertical: 14,
    ...shadow.card,
  },
  stat: { flex: 1, alignItems: "center" },
  statDivider: { width: 1, backgroundColor: colors.border },
  statValue: { fontSize: 22, fontWeight: "800", color: colors.text },
  statLabel: { marginTop: 2, fontSize: 12, color: colors.muted, fontWeight: "600" },
  sectionLabel: {
    marginTop: 18,
    marginBottom: 10,
    marginHorizontal: 20,
    fontSize: 13,
    fontWeight: "700",
    color: colors.muted,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  list: { paddingHorizontal: 16 },
  sectionHead: {
    marginTop: 18,
    marginBottom: 10,
    marginHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionLabelInline: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.muted,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  seeAll: { color: colors.brand, fontWeight: "700", fontSize: 13 },
  group: {
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadow.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowTitle: { fontWeight: "700", color: colors.text, fontSize: 15 },
  rowMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  emptyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 18,
  },
  emptyText: { color: colors.muted, fontSize: 14, fontWeight: "600" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand },
});

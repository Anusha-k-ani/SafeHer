import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { LoadingBlock, Screen } from "@/components/ui";
import { RISK_DOCK_CLEARANCE } from "@/components/RiskAlertDock";
import {
  fetchAnalysis,
  fetchSubscriptions,
  subscribeRiskArea,
  unsubscribeRiskArea,
} from "@/lib/suraksha";
import type { RiskSubscription } from "@/lib/types";
import { colors, radii, shadow } from "@/constants/theme";

type RiskAlert = {
  alert_id: string;
  hotspot_id?: string;
  area?: string;
  risk_level?: string;
  report_count?: number;
  reason?: string;
  last_seen?: string | null;
};

const DISCLAIMER =
  "Call 112. SurakshaSetu records in-app reports and Risk Alerts. It does not dispatch police, send SMS, or replace emergency services.";

function riskColor(level?: string) {
  const v = (level || "").toLowerCase();
  if (v === "high") return colors.danger;
  if (v === "medium") return colors.warning;
  if (v === "low") return colors.success;
  return colors.muted;
}

export default function AlertsScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<RiskAlert[]>([]);
  const [subs, setSubs] = useState<RiskSubscription[]>([]);
  const [subArea, setSubArea] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    setError("");
    if (!quiet) setRefreshing(true);
    try {
      const data = await fetchAnalysis("alerts");
      setAlerts(Array.isArray(data) ? (data as RiskAlert[]) : []);
      try {
        const s = await fetchSubscriptions();
        setSubs(s.subscriptions);
      } catch {
        setSubs([]);
      }
    } catch (err) {
      setAlerts([]);
      setError(err instanceof Error ? err.message : "Risk alerts unavailable");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(true);
      const id = setInterval(() => void load(true), 20_000);
      return () => clearInterval(id);
    }, [load]),
  );

  if (loading) return <LoadingBlock label="Loading risk alerts…" />;

  return (
    <Screen style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE + 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.brand} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Risk Alerts</Text>
          <Text style={styles.sub}>
            Alerts for areas with concentrated verified reports. Separate from Emergency SOS.
          </Text>
        </View>

        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
        </View>

        <Pressable style={styles.sosCard} onPress={() => router.push("/(citizen)/emergency")}>
          <Text style={styles.sosTitle}>Need emergency help?</Text>
          <Text style={styles.sosBody}>Open SOS for Call 112 or Create In-App Emergency Report</Text>
        </Pressable>

        <View style={styles.subBox}>
          <Text style={styles.subTitle}>Area subscriptions</Text>
          <Text style={styles.subHint}>Get a notice when a safety alert matches an area you follow.</Text>
          <View style={styles.subRow}>
            <TextInput
              style={styles.subInput}
              placeholder="e.g. Kalaburagi"
              placeholderTextColor={colors.muted}
              value={subArea}
              onChangeText={setSubArea}
            />
            <Pressable
              style={styles.subBtn}
              onPress={async () => {
                try {
                  await subscribeRiskArea(subArea);
                  setSubArea("");
                  await load();
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Subscribe failed");
                }
              }}
            >
              <Text style={styles.subBtnText}>Subscribe</Text>
            </Pressable>
          </View>
          {subs.map((s) => (
            <View key={s.id} style={styles.subItem}>
              <Text style={styles.subItemText}>{s.area}</Text>
              <Pressable
                onPress={async () => {
                  await unsubscribeRiskArea(s.id);
                  await load();
                }}
              >
                <Text style={styles.link}>Remove</Text>
              </Pressable>
            </View>
          ))}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!alerts.length && !error ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No risk alerts available</Text>
            <Text style={styles.emptyBody}>
              No alerts are ready right now. That does not mean every area is safe.
            </Text>
          </View>
        ) : null}

        {alerts.map((alert) => (
          <View key={alert.alert_id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.cardId}>{alert.alert_id}</Text>
              <View style={[styles.badge, { backgroundColor: riskColor(alert.risk_level) }]}>
                <Text style={styles.badgeText}>{alert.risk_level || "—"}</Text>
              </View>
            </View>
            <Text style={styles.cardArea}>{alert.area || "Unnamed area"}</Text>
            {alert.reason ? <Text style={styles.cardReason}>{alert.reason}</Text> : null}
            <Text style={styles.cardMeta}>
              Reports in cell: {alert.report_count ?? "—"}
              {alert.last_seen ? ` · Last seen ${alert.last_seen}` : ""}
            </Text>
            <Pressable onPress={() => router.push("/(citizen)/(tabs)/map")} hitSlop={8}>
              <Text style={styles.link}>View on Safety Map →</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, letterSpacing: -0.5 },
  sub: { marginTop: 6, fontSize: 14, lineHeight: 20, color: colors.muted },
  disclaimer: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: "#FCD34D",
    backgroundColor: "#FFFBEB",
    padding: 12,
  },
  disclaimerText: { color: "#92400E", fontSize: 13, lineHeight: 18, fontWeight: "600" },
  sosCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: radii.xl,
    backgroundColor: colors.brandDark,
    padding: 14,
    ...shadow.card,
  },
  sosTitle: { color: "#fff", fontWeight: "800", fontSize: 16 },
  sosBody: { marginTop: 4, color: "rgba(255,255,255,0.75)", fontSize: 13 },
  subBox: {
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
  },
  subTitle: { fontWeight: "800", color: colors.text, fontSize: 15 },
  subHint: { marginTop: 4, color: colors.muted, fontSize: 12, lineHeight: 17 },
  subRow: { marginTop: 10, flexDirection: "row", gap: 8 },
  subInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
  },
  subBtn: {
    borderRadius: radii.md,
    backgroundColor: colors.brand,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  subBtnText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  subItem: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  subItemText: { color: colors.text, fontWeight: "600" },
  error: { marginHorizontal: 20, marginBottom: 8, color: colors.danger, fontSize: 13 },
  empty: {
    marginHorizontal: 16,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 18,
  },
  emptyTitle: { fontWeight: "800", color: colors.text, fontSize: 15 },
  emptyBody: { marginTop: 6, color: colors.muted, fontSize: 13, lineHeight: 18 },
  card: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
    ...shadow.card,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  cardId: { fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase" },
  badge: { borderRadius: radii.full, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  cardArea: { marginTop: 8, fontSize: 17, fontWeight: "800", color: colors.text },
  cardReason: { marginTop: 6, fontSize: 13, color: colors.muted, lineHeight: 18 },
  cardMeta: { marginTop: 8, fontSize: 12, color: colors.muted },
  link: { marginTop: 10, color: colors.brand, fontWeight: "700", fontSize: 13 },
});

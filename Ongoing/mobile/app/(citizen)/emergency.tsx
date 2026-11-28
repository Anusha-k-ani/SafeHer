import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Screen } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING, RiskAlertButton } from "@/components/RiskAlertDock";
import { callNumber } from "@/lib/emergency";
import { HELPLINES } from "@/lib/helplines";
import { colors, radii, shadow } from "@/constants/theme";

const DISCLAIMER =
  "Call 112. SurakshaSetu records in-app reports and Risk Alerts. It does not dispatch police, send SMS, or replace emergency services.";

export default function EmergencyScreen() {
  const [showInApp, setShowInApp] = useState(false);
  const [calling, setCalling] = useState(false);

  return (
    <Screen style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Emergency / SOS</Text>
          <Text style={styles.sub}>
            If you are in danger, call 112 first. You can also save an emergency report in SurakshaSetu for authorities to review.
          </Text>
        </View>

        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
        </View>

        <Pressable
          style={styles.callBtn}
          disabled={calling}
          onPress={() => {
            setCalling(true);
            void callNumber("112").finally(() => setCalling(false));
          }}
        >
          {calling ? <ActivityIndicator color="#fff" /> : <Text style={styles.callBtnText}>Call 112</Text>}
        </Pressable>

        <Pressable style={styles.inAppBtn} onPress={() => setShowInApp((v) => !v)}>
          <Text style={styles.inAppBtnText}>{showInApp ? "Hide In-App Emergency Report" : "Create In-App Emergency Report"}</Text>
        </Pressable>

        {showInApp ? (
          <View style={styles.inAppCard}>
            <Text style={styles.inAppHint}>
              Press twice to save an emergency report. This does not dial 112.
            </Text>
            <RiskAlertButton />
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>Other helplines</Text>
        <View style={styles.group}>
          {HELPLINES.map((line) => (
            <Button
              key={line.number}
              label={`${line.name}: ${line.number}`}
              variant="ghost"
              onPress={() => callNumber(line.number)}
            />
          ))}
        </View>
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
    marginBottom: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: "#FCD34D",
    backgroundColor: "#FFFBEB",
    padding: 12,
  },
  disclaimerText: { color: "#92400E", fontSize: 13, lineHeight: 18, fontWeight: "600" },
  callBtn: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: radii.xl,
    backgroundColor: colors.danger,
    paddingVertical: 16,
    alignItems: "center",
    ...shadow.card,
  },
  callBtnText: { color: "#fff", fontWeight: "800", fontSize: 17 },
  inAppBtn: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: radii.xl,
    backgroundColor: colors.brandDark,
    paddingVertical: 16,
    alignItems: "center",
  },
  inAppBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  inAppCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: radii.xl,
    backgroundColor: colors.brandDark,
    padding: 14,
  },
  inAppHint: { color: "rgba(255,255,255,0.8)", fontSize: 13, marginBottom: 12, lineHeight: 18 },
  sectionLabel: {
    marginTop: 10,
    marginBottom: 10,
    marginHorizontal: 20,
    fontSize: 13,
    fontWeight: "700",
    color: colors.muted,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  group: {
    marginHorizontal: 16,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
});

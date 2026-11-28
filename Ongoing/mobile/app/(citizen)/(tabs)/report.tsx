import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Screen } from "@/components/ui";
import { ActionTile } from "@/components/ActionTile";
import { RISK_DOCK_CLEARANCE } from "@/components/RiskAlertDock";
import { colors, radii, shadow } from "@/constants/theme";

export default function ReportHub() {
  return (
    <Screen style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: RISK_DOCK_CLEARANCE + 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Report</Text>
          <Text style={styles.sub}>Choose what you want to report. You can add details and location on the next screen.</Text>
        </View>

        <View style={styles.list}>
          <ActionTile
            index={0}
            title="Incident / safety concern"
            body="Harassment, stalking, threats, and related reports"
            image={require("../../../assets/brand/actions/report.jpg")}
            accent="#0F766E"
            onPress={() => router.push("/(citizen)/incident")}
          />
          <ActionTile
            index={1}
            title="Streetlight / infrastructure"
            body="Lighting faults that make streets feel unsafe"
            image={require("../../../assets/brand/actions/map.jpg")}
            accent="#B45309"
            onPress={() => router.push("/(citizen)/streetlight")}
          />
        </View>

        <Pressable style={styles.linkCard} onPress={() => router.push("/(citizen)/my-reports")}>
          <View style={styles.linkIcon}>
            <FontAwesome name="folder-open" size={16} color={colors.brand} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.linkTitle}>Already filed?</Text>
            <Text style={styles.linkBody}>Track verification and status updates</Text>
          </View>
          <FontAwesome name="chevron-right" size={12} color={colors.muted} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0, backgroundColor: "#F3F7FA" },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, letterSpacing: -0.5 },
  sub: { marginTop: 6, fontSize: 15, color: colors.muted, lineHeight: 21 },
  list: { paddingHorizontal: 16 },
  linkCard: {
    marginTop: 4,
    marginHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 16,
    ...shadow.card,
  },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(15,118,110,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  linkTitle: { fontWeight: "700", color: colors.text, fontSize: 15 },
  linkBody: { marginTop: 2, color: colors.muted, fontSize: 12 },
});

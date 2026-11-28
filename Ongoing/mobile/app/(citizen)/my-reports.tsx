import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, EmptyState, LoadingBlock, Muted, Pill, Screen, Title } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING } from "@/components/RiskAlertDock";
import { useAuth } from "@/lib/auth";
import { citizenRealtimeSpecs, useRealtimeOrPoll } from "@/lib/realtime";
import { fetchLights, fetchMessages, fetchReports, sendMessage } from "@/lib/suraksha";
import { formatLocation, type IncidentReport, type ReportMessage, type StreetlightReport } from "@/lib/types";
import { colors, radii } from "@/constants/theme";

const STATUS_LABEL: Record<IncidentReport["status"], string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  verified: "Verified",
  flagged: "Flagged",
};

const STATUS_HELP: Record<IncidentReport["status"], string> = {
  submitted: "Your report was received and is waiting for an officer to review it.",
  under_review: "An officer is reviewing this report.",
  verified: "An officer accepted this report. Verified reports may support safety analysis.",
  flagged: "An officer marked this report for further attention. It is not counted as verified.",
};

export default function MyReportsScreen() {
  const { user } = useAuth();
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [lights, setLights] = useState<StreetlightReport[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ReportMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    setError("");
    if (!quiet) setRefreshing(true);
    try {
      const [r, l] = await Promise.all([fetchReports(), fetchLights()]);
      setReports(r.reports);
      setLights(l.lights);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reports");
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

  async function openThread(reportId: string) {
    if (openId === reportId) {
      setOpenId(null);
      return;
    }
    setOpenId(reportId);
    setDraft("");
    try {
      const data = await fetchMessages(reportId);
      setMessages(data.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load messages");
      setMessages([]);
    }
  }

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />}
      >
        <Title>My reports</Title>
        <Muted>Only your own reports appear here. Pull down to refresh status updates.</Muted>
        {error ? <Muted>{error}</Muted> : null}
        {!reports.length && !lights.length ? (
          <EmptyState title="No reports yet" body="Incidents and streetlight reports you file will show here." />
        ) : null}
        {reports.map((report) => (
          <Card key={report.id}>
            <Pill
              label={STATUS_LABEL[report.status]}
              tone={report.status === "verified" ? "ok" : report.status === "flagged" ? "bad" : "warn"}
            />
            <Title>{report.category}</Title>
            <Muted>Report ID: {report.id}</Muted>
            <Muted>{formatLocation(report.location)}</Muted>
            <Muted>
              {new Date(report.occurred_at || report.created_at).toLocaleString()}
            </Muted>
            {report.description?.trim() ? <Text style={styles.body}>{report.description}</Text> : null}
            <Muted>{STATUS_HELP[report.status]}</Muted>
            {report.flag_reason ? <Muted>Officer note: {report.flag_reason}</Muted> : null}
            <Pressable onPress={() => void openThread(report.id)}>
              <Text style={styles.link}>{openId === report.id ? "Hide messages" : "Messages"}</Text>
            </Pressable>
            {openId === report.id ? (
              <View style={styles.thread}>
                {!messages.length ? <Muted>No messages yet.</Muted> : null}
                {messages.map((m) => (
                  <View key={m.id} style={styles.msg}>
                    <Text style={styles.msgMeta}>
                      {m.sender_role} · {new Date(m.created_at).toLocaleString()}
                    </Text>
                    <Text style={styles.msgBody}>{m.body}</Text>
                  </View>
                ))}
                <TextInput
                  style={styles.input}
                  placeholder="Write a message…"
                  placeholderTextColor={colors.muted}
                  value={draft}
                  onChangeText={setDraft}
                />
                <Pressable
                  style={styles.send}
                  onPress={async () => {
                    try {
                      await sendMessage(report.id, draft);
                      setDraft("");
                      const data = await fetchMessages(report.id);
                      setMessages(data.messages);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Send failed");
                    }
                  }}
                >
                  <Text style={styles.sendText}>Send</Text>
                </Pressable>
              </View>
            ) : null}
          </Card>
        ))}
        {lights.map((light) => (
          <Card key={light.id}>
            <Pill label={light.status.replaceAll("_", " ")} tone="neutral" />
            <Title>{light.fault}</Title>
            <Muted>{formatLocation(light.location)}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { marginTop: 8, color: colors.text, fontSize: 14, lineHeight: 20 },
  link: { marginTop: 8, color: colors.brand, fontWeight: "700" },
  thread: { marginTop: 10, gap: 8 },
  msg: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 8,
    backgroundColor: colors.bg,
  },
  msgMeta: { fontSize: 11, color: colors.muted, fontWeight: "600" },
  msgBody: { marginTop: 2, color: colors.text, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
  },
  send: {
    alignSelf: "flex-start",
    backgroundColor: colors.brandDark,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sendText: { color: "#fff", fontWeight: "800" },
});

import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { EmptyState, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { RISK_DOCK_CLEARANCE_FLOATING } from "@/components/RiskAlertDock";
import { useAuth } from "@/lib/auth";
import { citizenRealtimeSpecs, useRealtimeOrPoll } from "@/lib/realtime";
import { fetchInbox, markAllNoticesRead, markNoticeRead } from "@/lib/suraksha";
import type { Notice } from "@/lib/types";
import { colors, radii } from "@/constants/theme";

export default function NotificationsScreen() {
  const { user } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    try {
      const data = await fetchInbox();
      setNotices(data.notices);
      setUnread(data.unread_count ?? data.notices.filter((n) => !n.read).length);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inbox");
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

  useRealtimeOrPoll(user?.id ? [{ table: "notices", filter: `user_id=eq.${user.id}` }] : [], () => void load(true));

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: RISK_DOCK_CLEARANCE_FLOATING }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load()} />}
      >
        <Title>Notifications</Title>
        <Muted>Updates about your reports and alerts. Unread: {unread}</Muted>
        {unread > 0 ? (
          <Pressable
            style={styles.markAll}
            onPress={async () => {
              await markAllNoticesRead();
              await load();
            }}
          >
            <Text style={styles.markAllText}>Mark all read</Text>
          </Pressable>
        ) : null}
        {error ? <Muted>{error}</Muted> : null}
        {!notices.length ? <EmptyState title="Inbox empty" body="Status updates for your reports will appear here." /> : null}
        {notices.map((notice) => (
          <View key={notice.id} style={[styles.card, !notice.read && styles.unread]}>
            <Text style={styles.cardTitle}>{notice.title}</Text>
            <Text style={styles.cardBody}>{notice.body}</Text>
            <Text style={styles.meta}>
              {new Date(notice.created_at).toLocaleString()} · {notice.status || (notice.read ? "read" : "delivered")}
            </Text>
            {!notice.read ? (
              <Pressable
                onPress={async () => {
                  await markNoticeRead(notice.id);
                  await load();
                }}
              >
                <Text style={styles.link}>Mark as read</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  markAll: {
    marginTop: 10,
    marginBottom: 8,
    alignSelf: "flex-start",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  markAllText: { fontWeight: "700", color: colors.brand },
  card: {
    marginTop: 10,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
  },
  unread: { borderColor: "#C7D2FE", backgroundColor: "#EEF2FF" },
  cardTitle: { fontWeight: "800", color: colors.text, fontSize: 16 },
  cardBody: { marginTop: 4, color: colors.muted, fontSize: 13, lineHeight: 18 },
  meta: { marginTop: 8, color: colors.muted, fontSize: 11 },
  link: { marginTop: 8, color: colors.brand, fontWeight: "700", fontSize: 13 },
});

import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, EmptyState, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { fetchInbox } from "@/lib/suraksha";
import type { Notice } from "@/lib/types";

export default function NotificationsScreen() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await fetchInbox();
      setNotices(data.notices);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inbox");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (loading) return <LoadingBlock />;

  return (
    <Screen style={{ padding: 0 }}>
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      >
        <Title>Notifications</Title>
        {error ? <Muted>{error}</Muted> : null}
        {!notices.length ? <EmptyState title="Inbox empty" body="Status updates for your reports will appear here." /> : null}
        {notices.map((notice) => (
          <Card key={notice.id}>
            <Title>{notice.title}</Title>
            <Muted>{notice.body}</Muted>
            <Muted>{new Date(notice.created_at).toLocaleString()}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

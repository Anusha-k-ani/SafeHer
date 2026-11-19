import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, LoadingBlock, Muted, Screen, Stat, Title } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { fetchInbox, fetchReports } from "@/lib/suraksha";

export default function CitizenHome() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [reportsWaiting, setReportsWaiting] = useState(0);
  const [notices, setNotices] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [reportsRes, inboxRes] = await Promise.all([fetchReports(), fetchInbox()]);
      setReportsWaiting(reportsRes.reports.filter((r) => r.status === "submitted" || r.status === "under_review").length);
      setNotices(inboxRes.notices.filter((n) => !n.read).length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load home");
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
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      >
        <Card>
          <Title>Welcome{user?.name ? `, ${user.name}` : ""}</Title>
          <Muted>Report incidents, track updates, and send an in-app risk alert when you need help.</Muted>
          {error ? <Muted>{error}</Muted> : null}
        </Card>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          <Stat label="Open reports" value={reportsWaiting} />
          <Stat label="Unread notices" value={notices} />
        </View>
        <Button label="File incident report" onPress={() => router.push("/(citizen)/incident")} />
        <Button label="Report streetlight" variant="secondary" onPress={() => router.push("/(citizen)/streetlight")} />
        <Button label="My reports" variant="ghost" onPress={() => router.push("/(citizen)/my-reports")} />
        <Button label="Notifications" variant="ghost" onPress={() => router.push("/(citizen)/notifications")} />
      </ScrollView>
    </Screen>
  );
}

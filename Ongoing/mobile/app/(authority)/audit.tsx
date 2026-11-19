import { useCallback, useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { useFocusEffect } from "expo-router";
import { Card, EmptyState, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { fetchInbox } from "@/lib/suraksha";
import type { Audit } from "@/lib/types";

export default function AuditScreen() {
  const [audit, setAudit] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await fetchInbox();
      setAudit(data.audit);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit unavailable");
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
        <Title>Audit log</Title>
        {error ? <Muted>{error}</Muted> : null}
        {!audit.length ? <EmptyState title="No audit events" /> : null}
        {audit.map((row) => (
          <Card key={row.id}>
            <Title>{row.action}</Title>
            <Muted>
              {row.target} · {row.detail}
            </Muted>
            <Muted>{new Date(row.at).toLocaleString()}</Muted>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

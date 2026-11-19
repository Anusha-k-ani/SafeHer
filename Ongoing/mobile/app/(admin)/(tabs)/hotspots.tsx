import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Card, EmptyState, ErrorText, LoadingBlock, Muted, Screen, Title } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fetchAnalysis } from "@/lib/suraksha";

export default function HotspotsScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [items, setItems] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void fetchAnalysis("hotspots")
        .then((data: any) => {
          const list = Array.isArray(data) ? data : data?.hotspots || data?.features || null;
          if (Array.isArray(list)) setItems(list.slice(0, 50));
          else setItems([{ id: "raw", summary: JSON.stringify(data).slice(0, 500) }]);
        })
        .catch((err: unknown) => setError(err instanceof ApiError ? err.message : "Failed"))
        .finally(() => setLoading(false));
    }, []),
  );

  if (loading) return <LoadingBlock />;
  return (
    <Screen>
      <Title>Hotspots</Title>
      <ErrorText>{error}</ErrorText>
      {!items.length ? <EmptyState title="No hotspot rows" /> : null}
      {items.map((item, index) => (
        <Card key={item.id || item.district || String(index)}>
          <Title>{item.district || item.name || item.id || `Hotspot ${index + 1}`}</Title>
          <Muted>{item.summary || JSON.stringify(item).slice(0, 220)}</Muted>
        </Card>
      ))}
    </Screen>
  );
}

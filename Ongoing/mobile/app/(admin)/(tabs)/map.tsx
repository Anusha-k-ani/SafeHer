import { useCallback, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect } from "expo-router";
import { LoadingBlock, Muted, Screen } from "@/components/ui";
import { buildSurakshaMapHtml } from "@/lib/mapHtml";
import { fetchReports, getCurrentPosition } from "@/lib/suraksha";

export default function AdminMap() {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        try {
          const [reports, myLoc] = await Promise.all([fetchReports(), getCurrentPosition()]);
          if (!alive) return;
          setHtml(buildSurakshaMapHtml({ reports: reports.reports, myLoc, title: "Admin map" }));
        } catch (err) {
          if (alive) setError(err instanceof Error ? err.message : "Map failed");
        } finally {
          if (alive) setLoading(false);
        }
      })();
      return () => {
        alive = false;
      };
    }, []),
  );

  if (loading) return <LoadingBlock />;
  if (error) {
    return (
      <Screen>
        <Muted>{error}</Muted>
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <WebView originWhitelist={["*"]} source={{ html }} style={{ flex: 1 }} />
    </View>
  );
}

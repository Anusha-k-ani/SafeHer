import { useCallback, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect } from "expo-router";
import { LoadingBlock, Muted, Screen } from "@/components/ui";
import { buildSurakshaMapHtml } from "@/lib/mapHtml";
import { fetchReports, fetchSos, getCurrentPosition } from "@/lib/suraksha";

export default function AuthorityMap() {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        try {
          const [reports, sos, myLoc] = await Promise.all([fetchReports(), fetchSos(), getCurrentPosition()]);
          if (!alive) return;
          setHtml(buildSurakshaMapHtml({ reports: reports.reports, alerts: sos.alerts, myLoc }));
          setError("");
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

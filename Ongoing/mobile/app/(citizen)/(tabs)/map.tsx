import { useCallback, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect } from "expo-router";
import { LoadingBlock, Muted, Screen } from "@/components/ui";
import { buildSurakshaMapHtml } from "@/lib/mapHtml";
import { fetchReports, getCurrentPosition } from "@/lib/suraksha";
import type { IncidentReport } from "@/lib/types";

export default function CitizenMap() {
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        setLoading(true);
        setError("");
        try {
          const [reportsRes, myLoc] = await Promise.all([fetchReports(), getCurrentPosition()]);
          if (!alive) return;
          const reports: IncidentReport[] = reportsRes.reports;
          setHtml(buildSurakshaMapHtml({ reports, myLoc }));
        } catch (err) {
          if (alive) setError(err instanceof Error ? err.message : "Map failed to load");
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

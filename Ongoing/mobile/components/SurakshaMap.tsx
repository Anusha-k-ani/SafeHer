import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { useFocusEffect } from "expo-router";
import * as Location from "expo-location";
import { ErrorText, LoadingBlock } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { coordsOf } from "@/lib/coords";
import { fetchLights, fetchReports, fetchSos } from "@/lib/suraksha";
import { buildSurakshaMapHtml, type MapPin } from "@/lib/surakshaMapHtml";

export function SurakshaMap() {
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [{ status }, reports, sos, lights] = await Promise.all([
        Location.requestForegroundPermissionsAsync(),
        fetchReports(),
        fetchSos(),
        fetchLights(),
      ]);
      let myLoc: { lat: number; lon: number } | null = null;
      if (status === "granted") {
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        myLoc = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      }

      const pins: MapPin[] = [];
      for (const r of reports.reports) {
        const c = coordsOf(r as any);
        if (!c) continue;
        pins.push({ id: r.id, lat: c.lat, lon: c.lon, color: "#C2410C", label: `Report · ${r.category} · ${r.status}` });
      }
      for (const a of sos.alerts) {
        const c = coordsOf(a as any);
        if (!c) continue;
        pins.push({ id: a.id, lat: c.lat, lon: c.lon, color: "#E02424", label: `SOS · ${a.status}` });
      }
      for (const l of lights.lights) {
        const c = coordsOf(l as any);
        if (!c) continue;
        pins.push({ id: l.id, lat: c.lat, lon: c.lon, color: "#CA8A04", label: `Light · ${l.fault} · ${l.status}` });
      }
      setHtml(buildSurakshaMapHtml({ pins, myLoc }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Map failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const source = useMemo(() => ({ html }), [html]);

  if (loading) return <LoadingBlock />;
  if (error) {
    return (
      <View style={{ padding: 16 }}>
        <ErrorText>{error}</ErrorText>
      </View>
    );
  }

  return <WebView originWhitelist={["*"]} source={source} style={{ flex: 1 }} />;
}

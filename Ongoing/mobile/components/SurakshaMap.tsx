import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { ErrorText, LoadingBlock, Muted } from "@/components/ui";
import { LeafletMapFrame } from "@/components/LeafletMapFrame";
import { ApiError } from "@/lib/api";
import { coordsOf } from "@/lib/coords";
import { api } from "@/lib/api";
import { fetchLights, fetchReports, fetchSos, getCurrentPosition } from "@/lib/suraksha";
import { buildSurakshaMapHtml, type MapPin } from "@/lib/surakshaMapHtml";
import { colors, radii } from "@/constants/theme";

type Props = {
  title?: string;
  /** When false, skip SOS fetch (citizen map). Lights/reports still load. */
  includeOps?: boolean;
  includeHotspots?: boolean;
};

export function SurakshaMap({ title = "Safety map", includeOps = true, includeHotspots = true }: Props) {
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pinCount, setPinCount] = useState(0);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const emptyReports = { reports: [] as Awaited<ReturnType<typeof fetchReports>>["reports"] };
      const emptySos = { alerts: [] as Awaited<ReturnType<typeof fetchSos>>["alerts"] };
      const emptyLights = { lights: [] as Awaited<ReturnType<typeof fetchLights>>["lights"] };
      const reportsP = fetchReports().catch(() => emptyReports);
      const sosP = includeOps ? fetchSos().catch(() => emptySos) : Promise.resolve(emptySos);
      const lightsP = fetchLights().catch(() => emptyLights);
      const hotspotsP = includeHotspots
        ? api<unknown>("/api/suraksha/analysis/hotspots").catch(() => [])
        : Promise.resolve([]);
      const locP = getCurrentPosition();

      const [reports, sos, lights, hotspotsRaw, myLoc] = await Promise.all([
        reportsP,
        sosP,
        lightsP,
        hotspotsP,
        locP,
      ]);

      const pins: MapPin[] = [];
      for (const r of reports.reports) {
        const c = coordsOf(r as any);
        if (!c) continue;
        pins.push({
          id: r.id,
          lat: c.lat,
          lon: c.lon,
          color: r.status === "flagged" ? "#B45309" : r.status === "verified" ? "#0F766E" : "#0369A1",
          label: `Report · ${r.category} · ${r.status}`,
        });
      }
      for (const a of sos.alerts) {
        const c = coordsOf(a as any);
        if (!c) continue;
        pins.push({ id: a.id, lat: c.lat, lon: c.lon, color: "#E02424", label: `Emergency report · ${a.status}` });
      }
      for (const l of lights.lights) {
        const c = coordsOf(l as any);
        if (!c) continue;
        pins.push({ id: l.id, lat: c.lat, lon: c.lon, color: "#CA8A04", label: `Streetlight · ${l.fault} · ${l.status}` });
      }
      const hotspots = Array.isArray(hotspotsRaw) ? hotspotsRaw : [];
      for (const h of hotspots as { hotspot_id?: string; latitude?: number; longitude?: number; risk_level?: string; area?: string }[]) {
        if (h.latitude == null || h.longitude == null) continue;
        pins.push({
          id: h.hotspot_id || `hs-${h.latitude}`,
          lat: h.latitude,
          lon: h.longitude,
          color: h.risk_level === "High" ? "#BE123C" : h.risk_level === "Medium" ? "#C2410C" : "#4338CA",
          label: `Hotspot · ${h.area || h.hotspot_id || "area"} · ${h.risk_level || ""}`,
        });
      }

      setPinCount(pins.length);
      setHtml(buildSurakshaMapHtml({ pins, myLoc, title }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Map failed to load");
    } finally {
      setLoading(false);
    }
  }, [includeHotspots, includeOps, title]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const frame = useMemo(() => <LeafletMapFrame html={html} />, [html]);

  if (loading) return <LoadingBlock label="Loading map…" />;
  if (error) {
    return (
      <View style={styles.fallback}>
        <ErrorText>{error}</ErrorText>
        <Pressable onPress={() => void load()} style={styles.retry}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.mapWrap}>{frame}</View>
      <View style={styles.legend}>
        <Muted>
          {pinCount === 0
            ? "No map pins yet — file a report or wait for verified hotspot layers."
            : `${pinCount} locations · reports, hotspots, and your own pins when available`}
        </Muted>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  mapWrap: { flex: 1, minHeight: 320 },
  legend: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  fallback: {
    flex: 1,
    padding: 20,
    justifyContent: "center",
    gap: 12,
  },
  retry: {
    alignSelf: "flex-start",
    backgroundColor: colors.brand,
    borderRadius: radii.full,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  retryText: { color: "#fff", fontWeight: "700" },
});

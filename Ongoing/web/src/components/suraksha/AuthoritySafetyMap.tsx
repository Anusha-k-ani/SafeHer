"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Layers } from "lucide-react";
import { formatLocation } from "@/lib/suraksha/domain";
import { RISK_COLOR, type AnalysisHotspot } from "@/lib/analysis";
import { EmptyState } from "@/components/suraksha/design/EmptyState";

type Report = {
  id: string;
  category: string;
  status: string;
  occurred_at?: string;
  location: {
    latitude?: number | null;
    longitude?: number | null;
    district?: string | null;
    street_name?: string | null;
    locality?: string | null;
    display_name?: string | null;
    note?: string;
  };
};

type SosAlert = {
  id: string;
  status: string;
  user_message?: string;
  location: { latitude?: number | null; longitude?: number | null };
};

type Light = {
  id: string;
  fault: string;
  status: string;
  location: { latitude?: number | null; longitude?: number | null };
};

type Selection =
  | { kind: "report"; item: Report }
  | { kind: "sos"; item: SosAlert }
  | { kind: "hotspot"; item: AnalysisHotspot }
  | { kind: "light"; item: Light }
  | null;

function hasCoords(loc: { latitude?: number | null; longitude?: number | null } | null | undefined) {
  return loc?.latitude != null && loc?.longitude != null && !Number.isNaN(Number(loc.latitude)) && !Number.isNaN(Number(loc.longitude));
}

export function AuthoritySafetyMap() {
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<{
    incidents: L.LayerGroup;
    verified: L.LayerGroup;
    hotspots: L.LayerGroup;
    heat: L.LayerGroup;
    sos: L.LayerGroup;
    lights: L.LayerGroup;
  } | null>(null);

  const [reports, setReports] = useState<Report[]>([]);
  const [sos, setSos] = useState<SosAlert[]>([]);
  const [lights, setLights] = useState<Light[]>([]);
  const [hotspots, setHotspots] = useState<AnalysisHotspot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Selection>(null);

  const [showAllIncidents, setShowAllIncidents] = useState(true);
  const [showVerifiedOnly, setShowVerifiedOnly] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showHeat, setShowHeat] = useState(true);
  const [showSos, setShowSos] = useState(false);
  const [showLights, setShowLights] = useState(false);
  const [category, setCategory] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const [rRes, sRes, lRes, hRes] = await Promise.all([
          fetch("/api/suraksha/reports", { cache: "no-store" }),
          fetch("/api/suraksha/sos", { cache: "no-store" }),
          fetch("/api/suraksha/lights", { cache: "no-store" }),
          fetch("/api/suraksha/analysis/hotspots", { cache: "no-store" }),
        ]);
        if (!alive) return;
        if (rRes.ok) {
          const d = await rRes.json();
          setReports(Array.isArray(d.reports) ? d.reports : []);
        }
        if (sRes.ok) {
          const d = await sRes.json();
          setSos(Array.isArray(d.alerts) ? d.alerts : []);
        } else {
          setSos([]);
        }
        if (lRes.ok) {
          const d = await lRes.json();
          setLights(Array.isArray(d.lights) ? d.lights : []);
        } else {
          setLights([]);
        }
        if (hRes.ok) {
          const d = await hRes.json();
          setHotspots(Array.isArray(d) ? d : []);
        } else {
          setHotspots([]);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "The map could not be loaded. Please try again.");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const categories = useMemo(
    () => [...new Set(reports.map((r) => r.category).filter(Boolean))].sort(),
    [reports],
  );

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (!hasCoords(r.location)) return false;
      if (showVerifiedOnly && r.status !== "verified") return false;
      if (category && r.category !== category) return false;
      if (fromDate) {
        const t = Date.parse(r.occurred_at || "");
        if (!Number.isNaN(t) && t < Date.parse(`${fromDate}T00:00:00`)) return false;
      }
      if (toDate) {
        const t = Date.parse(r.occurred_at || "");
        if (!Number.isNaN(t) && t > Date.parse(`${toDate}T23:59:59`)) return false;
      }
      return true;
    });
  }, [reports, showVerifiedOnly, category, fromDate, toDate]);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const map = L.map(mapEl.current, { center: [12.97, 77.59], zoom: 12, zoomControl: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);
    const incidents = L.layerGroup().addTo(map);
    const verified = L.layerGroup().addTo(map);
    const hotspotsLayer = L.layerGroup().addTo(map);
    const heat = L.layerGroup().addTo(map);
    const sosLayer = L.layerGroup();
    const lightsLayer = L.layerGroup();
    layersRef.current = { incidents, verified, hotspots: hotspotsLayer, heat, sos: sosLayer, lights: lightsLayer };
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 80);
    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;

    layers.incidents.clearLayers();
    layers.verified.clearLayers();
    layers.hotspots.clearLayers();
    layers.heat.clearLayers();
    layers.sos.clearLayers();
    layers.lights.clearLayers();

    if (showAllIncidents || showVerifiedOnly) {
      for (const r of filteredReports) {
        const lat = Number(r.location.latitude);
        const lon = Number(r.location.longitude);
        const color =
          r.status === "verified" ? "#16A34A" : r.status === "flagged" ? "#D97706" : "#4F46E5";
        const marker = L.circleMarker([lat, lon], {
          radius: 7,
          color: "#fff",
          weight: 2,
          fillColor: color,
          fillOpacity: 0.92,
        });
        marker.bindPopup(`<strong>${escapeHtml(r.category)}</strong><br/>${escapeHtml(r.status)}<br/>${escapeHtml(r.id)}`);
        marker.on("click", () => setSelected({ kind: "report", item: r }));
        if (showVerifiedOnly) layers.verified.addLayer(marker);
        else layers.incidents.addLayer(marker);
      }
    }

    if (showHotspots || showHeat) {
      for (const h of hotspots) {
        if (h.latitude == null || h.longitude == null) continue;
        const color = RISK_COLOR[h.risk_level] || "#4F46E5";
        if (showHeat) {
          const radius = Math.min(420, 80 + h.report_count * 18);
          L.circle([h.latitude, h.longitude], {
            radius,
            color,
            weight: 1,
            fillColor: color,
            fillOpacity: 0.18,
          }).addTo(layers.heat);
        }
        if (showHotspots) {
          const m = L.circleMarker([h.latitude, h.longitude], {
            radius: 9,
            color: "#fff",
            weight: 2,
            fillColor: color,
            fillOpacity: 0.95,
          });
          m.bindPopup(
            `<strong>${escapeHtml(h.hotspot_id)}</strong><br/>${escapeHtml(h.area)} · ${escapeHtml(h.risk_level)}<br/>${h.report_count} reports`,
          );
          m.on("click", () => setSelected({ kind: "hotspot", item: h }));
          layers.hotspots.addLayer(m);
        }
      }
    }

    if (showSos) {
      map.addLayer(layers.sos);
      for (const a of sos) {
        if (!hasCoords(a.location)) continue;
        const m = L.circleMarker([Number(a.location.latitude), Number(a.location.longitude)], {
          radius: 8,
          color: "#fff",
          weight: 2,
          fillColor: "#DC2626",
          fillOpacity: 0.95,
        });
        m.bindPopup(`<strong>Emergency report</strong><br/>${escapeHtml(a.id)} · ${escapeHtml(a.status)}`);
        m.on("click", () => setSelected({ kind: "sos", item: a }));
        layers.sos.addLayer(m);
      }
    } else {
      map.removeLayer(layers.sos);
    }

    if (showLights) {
      map.addLayer(layers.lights);
      for (const light of lights) {
        if (!hasCoords(light.location)) continue;
        const m = L.circleMarker([Number(light.location.latitude), Number(light.location.longitude)], {
          radius: 6,
          color: "#fff",
          weight: 2,
          fillColor: "#CA8A04",
          fillOpacity: 0.95,
        });
        m.bindPopup(`<strong>Streetlight</strong><br/>${escapeHtml(light.fault)} · ${escapeHtml(light.status)}`);
        m.on("click", () => setSelected({ kind: "light", item: light }));
        layers.lights.addLayer(m);
      }
    } else {
      map.removeLayer(layers.lights);
    }

    const bounds: L.LatLngExpression[] = [];
    filteredReports.forEach((r) => bounds.push([Number(r.location.latitude), Number(r.location.longitude)]));
    if (showHotspots || showHeat) hotspots.forEach((h) => bounds.push([h.latitude, h.longitude]));
    if (bounds.length > 1) map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40] });
    setTimeout(() => map.invalidateSize(), 60);
  }, [
    filteredReports,
    hotspots,
    sos,
    lights,
    showAllIncidents,
    showVerifiedOnly,
    showHotspots,
    showHeat,
    showSos,
    showLights,
  ]);

  const pinCount =
    (showAllIncidents || showVerifiedOnly ? filteredReports.length : 0) +
    (showHotspots ? hotspots.length : 0) +
    (showSos ? sos.filter((a) => hasCoords(a.location)).length : 0) +
    (showLights ? lights.filter((l) => hasCoords(l.location)).length : 0);

  return (
    <div className="flex h-[calc(100dvh-7.5rem)] min-h-[520px] flex-col lg:flex-row">
      <aside className="z-10 w-full shrink-0 overflow-y-auto border-b border-[var(--border)] bg-white lg:w-80 lg:border-b-0 lg:border-r">
        <div className="space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-[var(--navy)]">Map layers</h2>
          </div>
          <LayerToggle label="All reports" checked={showAllIncidents && !showVerifiedOnly} onChange={(v) => { setShowAllIncidents(v); if (v) setShowVerifiedOnly(false); }} />
          <LayerToggle label="Verified reports" checked={showVerifiedOnly} onChange={(v) => { setShowVerifiedOnly(v); if (v) setShowAllIncidents(true); }} />
          <LayerToggle label="Safety hotspots" checked={showHotspots} onChange={setShowHotspots} />
          <LayerToggle label="Risk intensity" checked={showHeat} onChange={setShowHeat} />
          <LayerToggle label="Emergency reports" checked={showSos} onChange={setShowSos} />
          <LayerToggle label="Streetlights" checked={showLights} onChange={setShowLights} />

          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">Filters</p>
            <select className="w-full rounded-xl border border-[var(--border)] bg-white px-3 py-2 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <label className="block text-xs text-[var(--muted)]">
              From
              <input type="date" className="mt-1 w-full rounded-xl border border-[var(--border)] px-3 py-2 text-sm" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </label>
            <label className="block text-xs text-[var(--muted)]">
              To
              <input type="date" className="mt-1 w-full rounded-xl border border-[var(--border)] px-3 py-2 text-sm" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </label>
            <button
              type="button"
              className="w-full rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--navy)] hover:bg-[var(--background)]"
              onClick={() => { setCategory(""); setFromDate(""); setToDate(""); setShowVerifiedOnly(false); setShowAllIncidents(true); }}
            >
              Reset filters
            </button>
          </div>

          <div className="rounded-xl bg-[var(--background)] p-3 text-xs text-[var(--muted)]">
            Showing <strong className="text-[var(--navy)]">{pinCount}</strong> map markers from current records.
            Police stations and hospitals are not available as map layers.
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>
      </aside>

      <div className="relative min-h-0 min-w-0 flex-1">
        {loading ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 text-sm text-[var(--muted)]">Loading map…</div>
        ) : null}
        <div ref={mapEl} className="h-full w-full" />
        <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-[var(--border)] bg-white/95 px-3 py-2 text-xs shadow-sm">
          <p className="font-semibold text-[var(--navy)]">Legend</p>
          <p><span className="mr-1 inline-block h-2 w-2 rounded-full bg-indigo-600" />Reported incident</p>
          <p><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-600" />Verified incident</p>
          <p><span className="mr-1 inline-block h-2 w-2 rounded-full bg-red-600" />Hotspot / emergency</p>
          <p><span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />Streetlight</p>
        </div>
        <button
          type="button"
          className="absolute bottom-4 right-4 z-[500] inline-flex items-center gap-2 rounded-full bg-[var(--navy)] px-4 py-2 text-sm font-semibold text-white shadow-lg"
          onClick={() => {
            const map = mapRef.current;
            if (!map || !navigator.geolocation) return;
            navigator.geolocation.getCurrentPosition((pos) => {
              map.setView([pos.coords.latitude, pos.coords.longitude], 14);
            });
          }}
        >
          <LocateFixed className="h-4 w-4" /> Locate
        </button>
        {!loading && pinCount === 0 ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto max-w-md px-4">
            <EmptyState title="Nothing to show for these filters" body="Try other layers or filters, or update safety information if you expect hotspots." />
          </div>
        ) : null}
      </div>

      <aside className="w-full shrink-0 overflow-y-auto border-t border-[var(--border)] bg-white lg:w-80 lg:border-l lg:border-t-0">
        <div className="p-4">
          <h2 className="text-sm font-bold text-[var(--navy)]">Selection</h2>
          {!selected ? (
            <p className="mt-3 text-sm text-[var(--muted)]">Select a marker or hotspot cell for details.</p>
          ) : selected.kind === "report" ? (
            <Detail
              title={selected.item.category}
              rows={[
                ["ID", selected.item.id],
                ["Status", selected.item.status],
                ["Location", formatLocation(selected.item.location as never)],
              ]}
            />
          ) : selected.kind === "hotspot" ? (
            <Detail
              title={selected.item.hotspot_id}
              rows={[
                ["Area", selected.item.area],
                ["Risk", selected.item.risk_level],
                ["Reports", String(selected.item.report_count)],
                ["Last seen", selected.item.last_seen || "—"],
              ]}
            />
          ) : selected.kind === "sos" ? (
            <Detail
              title="Emergency report"
              rows={[
                ["ID", selected.item.id],
                ["Status", selected.item.status],
                ["Message", selected.item.user_message || "—"],
              ]}
            />
          ) : (
            <Detail
              title="Streetlight"
              rows={[
                ["ID", selected.item.id],
                ["Fault", selected.item.fault],
                ["Status", selected.item.status],
              ]}
            />
          )}
        </div>
      </aside>
    </div>
  );
}

function LayerToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border)] px-3 py-2 text-sm">
      <span className="text-[var(--navy)]">{label}</span>
      <input type="checkbox" className="h-4 w-4 accent-indigo-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function Detail({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div className="mt-3 space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--background)] p-3">
      <p className="font-bold text-[var(--navy)]">{title}</p>
      {rows.map(([k, v]) => (
        <p key={k} className="text-xs text-[var(--muted)]">
          <span className="font-semibold text-[var(--navy)]">{k}: </span>
          {v}
        </p>
      ))}
    </div>
  );
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

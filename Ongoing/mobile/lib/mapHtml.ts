import { coordsOf } from "./coords";
import { buildSurakshaMapHtml as buildPinsHtml, type MapPin } from "./surakshaMapHtml";
import type { IncidentReport, SosAlert } from "./types";

/** Adapter used by older screens — builds the shared Leaflet HTML. */
export function buildSurakshaMapHtml(opts: {
  reports: IncidentReport[];
  alerts?: SosAlert[];
  myLoc: { lat: number; lon: number } | null;
  title?: string;
}): string {
  const pins: MapPin[] = [];
  for (const r of opts.reports) {
    const c = coordsOf(r as any);
    if (!c) continue;
    pins.push({
      id: r.id,
      lat: c.lat,
      lon: c.lon,
      color: r.status === "flagged" ? "#B45309" : "#0F766E",
      label: `Report · ${r.category} · ${r.status}`,
    });
  }
  for (const a of opts.alerts || []) {
    const c = coordsOf(a as any);
    if (!c) continue;
    pins.push({ id: a.id, lat: c.lat, lon: c.lon, color: "#E02424", label: `Risk Alert · ${a.status}` });
  }
  return buildPinsHtml({ pins, myLoc: opts.myLoc, title: opts.title });
}

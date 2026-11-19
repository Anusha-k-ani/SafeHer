import { formatLocation, type IncidentReport, type SosAlert } from "./types";

/** Leaflet + OSM HTML for WebView — no Google Maps API key required. */
export function buildSurakshaMapHtml(opts: {
  reports: IncidentReport[];
  alerts?: SosAlert[];
  myLoc: { lat: number; lon: number } | null;
  title?: string;
}): string {
  const reports = opts.reports
    .filter((r) => r.location?.latitude != null && r.location?.longitude != null)
    .map((r) => ({
      id: r.id,
      lat: r.location.latitude as number,
      lon: r.location.longitude as number,
      label: r.category,
      status: r.status,
      place: formatLocation(r.location),
    }));

  const alerts = (opts.alerts || [])
    .filter((a) => a.location?.latitude != null && a.location?.longitude != null)
    .map((a) => ({
      id: a.id,
      lat: a.location.latitude as number,
      lon: a.location.longitude as number,
      status: a.status,
    }));

  const center = opts.myLoc || reports[0] || alerts[0] || { lat: 12.9716, lon: 77.5946 };

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; margin: 0; }
    .badge { background:#0F766E; color:#fff; border-radius:8px; padding:4px 8px; font:12px sans-serif; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map').setView([${center.lat}, ${center.lon}], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    const reports = ${JSON.stringify(reports)};
    const alerts = ${JSON.stringify(alerts)};
    reports.forEach((r) => {
      L.circleMarker([r.lat, r.lon], {
        radius: 8,
        color: r.status === 'flagged' ? '#B45309' : '#0F766E',
        fillColor: r.status === 'verified' ? '#14B8A6' : '#0F766E',
        fillOpacity: 0.8
      }).addTo(map).bindPopup('<b>' + r.label + '</b><br/>' + r.status + '<br/>' + r.place);
    });
    alerts.forEach((a) => {
      L.circleMarker([a.lat, a.lon], {
        radius: 10,
        color: '#E02424',
        fillColor: '#F87171',
        fillOpacity: 0.9
      }).addTo(map).bindPopup('<b>SOS</b><br/>' + a.status);
    });
    ${
      opts.myLoc
        ? `L.marker([${opts.myLoc.lat}, ${opts.myLoc.lon}]).addTo(map).bindPopup('You are here');`
        : ""
    }
  </script>
</body>
</html>`;
}

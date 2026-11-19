/** Leaflet HTML for Suraksha workflow markers (reports / SOS / lights). */

export type MapPin = {
  id: string;
  lat: number;
  lon: number;
  color: string;
  label: string;
};

export function buildSurakshaMapHtml(opts: {
  pins: MapPin[];
  myLoc?: { lat: number; lon: number } | null;
  center?: { lat: number; lon: number };
}): string {
  const center = opts.myLoc || opts.center || { lat: 12.9716, lon: 77.5946 };
  const payload = JSON.stringify({
    pins: opts.pins,
    myLoc: opts.myLoc || null,
    center,
  });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { height: 100%; margin: 0; }
  .pin { background: transparent; border: none; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const data = ${payload};
  const map = L.map('map').setView([data.center.lat, data.center.lon], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  const bounds = [];
  for (const p of data.pins) {
    const marker = L.circleMarker([p.lat, p.lon], {
      radius: 8,
      color: '#fff',
      weight: 2,
      fillColor: p.color,
      fillOpacity: 0.95,
    }).addTo(map);
    marker.bindPopup(p.label);
    bounds.push([p.lat, p.lon]);
  }
  if (data.myLoc) {
    L.circleMarker([data.myLoc.lat, data.myLoc.lon], {
      radius: 10,
      color: '#0F766E',
      weight: 3,
      fillColor: '#5EEAD4',
      fillOpacity: 0.9,
    }).addTo(map).bindPopup('You are here');
    bounds.push([data.myLoc.lat, data.myLoc.lon]);
  }
  if (bounds.length > 1) map.fitBounds(bounds, { padding: [30, 30] });
</script>
</body>
</html>`;
}

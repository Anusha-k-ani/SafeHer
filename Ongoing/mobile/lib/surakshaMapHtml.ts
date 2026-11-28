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
  title?: string;
}): string {
  const center = opts.myLoc || opts.center || opts.pins[0] || { lat: 12.9716, lon: 77.5946 };
  const payload = JSON.stringify({
    pins: opts.pins,
    myLoc: opts.myLoc || null,
    center,
    title: opts.title || "Safety map",
  });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; background: #EEF4F8; }
  .banner {
    position: absolute; z-index: 1000; left: 12px; right: 12px; top: 12px;
    background: rgba(255,255,255,0.95); border: 1px solid #D5DEE8; border-radius: 12px;
    padding: 10px 12px; font: 600 13px/1.35 -apple-system, BlinkMacSystemFont, sans-serif; color: #0B1D33;
    box-shadow: 0 8px 20px rgba(11,29,51,0.08);
  }
  .banner span { display:block; margin-top: 2px; font-weight: 500; color: #64748B; font-size: 12px; }
</style>
</head>
<body>
<div class="banner" id="banner"></div>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
<script>
  const data = ${payload};
  const banner = document.getElementById('banner');
  banner.innerHTML = data.title + '<span>' + data.pins.length + ' marked locations</span>';
  const map = L.map('map', { zoomControl: true }).setView([data.center.lat, data.center.lon], 13);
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
  if (bounds.length > 1) map.fitBounds(bounds, { padding: [36, 36] });
  else if (bounds.length === 1) map.setView(bounds[0], 14);
  setTimeout(function () { map.invalidateSize(true); }, 80);
  setTimeout(function () { map.invalidateSize(true); }, 320);
  window.addEventListener('resize', function () { map.invalidateSize(true); });
</script>
</body>
</html>`;
}

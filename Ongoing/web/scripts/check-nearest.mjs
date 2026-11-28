/** Pure check for suggestNearestUnit / haversine nearest selection. */
function haversineKm(aLat, aLon, bLat, bLon) {
  const r = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(s)));
}

function suggestNearestUnit(lat, lon, units) {
  if (lat == null || lon == null) return null;
  let best = null;
  for (const unit of units) {
    if (unit.availability === "unavailable") continue;
    if (unit.last_latitude == null || unit.last_longitude == null) continue;
    const distance_km = haversineKm(lat, lon, unit.last_latitude, unit.last_longitude);
    if (!best || distance_km < best.distance_km) best = { unit, distance_km };
  }
  return best;
}

const units = [
  { id: "far", availability: "available", last_latitude: 12.97, last_longitude: 77.59 },
  { id: "near", availability: "available", last_latitude: 17.3, last_longitude: 76.85 },
  { id: "off", availability: "unavailable", last_latitude: 17.29, last_longitude: 76.84 },
];

const pick = suggestNearestUnit(17.3297, 76.8343, units);
if (!pick || pick.unit.id !== "near") {
  console.error("FAIL expected near unit", pick);
  process.exit(1);
}
if (suggestNearestUnit(null, null, units) !== null) {
  console.error("FAIL null coords");
  process.exit(1);
}
console.log("OK nearest check", pick.distance_km.toFixed(2), "km");

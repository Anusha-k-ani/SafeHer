/** Pull lat/lon from either nested LocationFix or flat fields. */
export function coordsOf(item: {
  latitude?: number | null;
  longitude?: number | null;
  location?: { latitude?: number | null; longitude?: number | null } | null;
}): { lat: number; lon: number } | null {
  const lat = item.location?.latitude ?? item.latitude ?? null;
  const lon = item.location?.longitude ?? item.longitude ?? null;
  if (lat == null || lon == null || Number.isNaN(Number(lat)) || Number.isNaN(Number(lon))) return null;
  return { lat: Number(lat), lon: Number(lon) };
}

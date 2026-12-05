import type { ExternalFacility, GeocodeResult } from "@/types";

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Real great-circle distance in km rounded to 0.1 km. */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const dist = 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.round(dist * 10) / 10;
}

/** Free Google Maps directions / search URL without requiring any paid API key. */
export function googleMapsUrl(dest: { lat: number; lng: number }, origin?: { lat: number; lng: number }): string {
  const dst = `${dest.lat.toFixed(6)},${dest.lng.toFixed(6)}`;
  if (origin) {
    const src = `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`;
    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(src)}&destination=${encodeURIComponent(dst)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dst)}`;
}

/** Build an Overpass QL query for diagnostic labs and healthcare clinics around coordinates. */
export function overpassQueryForNearby(lat: number, lng: number, radiusMeters: number): string {
  const r = Math.max(500, Math.min(25000, Math.round(radiusMeters)));
  const latFixed = lat.toFixed(5);
  const lngFixed = lng.toFixed(5);
  return `[out:json][timeout:12];
(
  node["healthcare"~"laboratory|diagnostic|clinic|hospital|centre|blood_donation"](around:${r},${latFixed},${lngFixed});
  way["healthcare"~"laboratory|diagnostic|clinic|hospital|centre|blood_donation"](around:${r},${latFixed},${lngFixed});
  node["amenity"~"clinic|hospital|doctors"](around:${r},${latFixed},${lngFixed});
  way["amenity"~"clinic|hospital|doctors"](around:${r},${latFixed},${lngFixed});
);
out center tags 40;`;
}

export interface RawOverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function formatOsmCategory(tags: Record<string, string>): string {
  const hc = tags.healthcare;
  const am = tags.amenity;
  if (hc === "laboratory" || hc === "diagnostic") return "Diagnostic laboratory";
  if (hc === "blood_donation") return "Blood centre";
  if (hc === "hospital" || am === "hospital") return "Hospital";
  if (hc === "clinic" || am === "clinic") return "Clinic";
  if (am === "doctors") return "Doctor / clinic";
  return "Healthcare facility";
}

function formatOsmAddress(tags: Record<string, string>): string | undefined {
  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"] || tags["addr:neighbourhood"] || tags["addr:locality"],
    tags["addr:city"] || tags["addr:town"] || tags["addr:district"],
    tags["addr:postcode"],
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(", ");
  return tags["addr:full"] || undefined;
}

/**
 * Normalize raw Overpass API elements into honest unverified external listings.
 * Never fabricates ratings, prices, trust scores, or test availability.
 */
export function parseOverpassElements(
  elements: RawOverpassElement[],
  origin: { lat: number; lng: number },
): ExternalFacility[] {
  const seen = new Set<string>();
  const out: ExternalFacility[] = [];

  for (const el of elements) {
    const key = `${el.type}:${el.id}`;
    if (seen.has(key)) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== "number" || typeof lon !== "number") continue;

    const tags = el.tags ?? {};
    const name = tags["name:en"] || tags.name || tags.brand || tags.operator;
    if (!name || !name.trim()) continue;

    seen.add(key);
    out.push({
      id: `osm-${el.type}-${el.id}`,
      osmType: el.type,
      osmId: el.id,
      name: name.trim(),
      category: formatOsmCategory(tags),
      address: formatOsmAddress(tags),
      phone: tags.phone || tags["contact:phone"] || undefined,
      hours: tags.opening_hours || undefined,
      lat,
      lng: lon,
      distanceKm: haversineKm(origin, { lat, lng: lon }),
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
      source: "openstreetmap",
      verifiedByPahunch: false,
    });
  }

  return out.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 25);
}

export interface RawNominatimItem {
  place_id: number | string;
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  addresstype?: string;
}

export function parseNominatimResults(items: RawNominatimItem[]): GeocodeResult[] {
  const out: GeocodeResult[] = [];
  for (const item of items) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    out.push({
      id: String(item.place_id),
      displayName: item.display_name,
      lat,
      lng,
      type: item.addresstype || item.type || "place",
    });
  }
  return out;
}

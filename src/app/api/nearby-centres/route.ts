import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, userForToken } from "@/server/auth";
import { rateLimit } from "@/server/rateLimit";
import { overpassQueryForNearby, parseNominatimResults, parseOverpassElements, type RawNominatimItem, type RawOverpassElement } from "@/lib/geo";

export const runtime = "nodejs";

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
/** Override with OVERPASS_URL to use another public Overpass instance. */
const OVERPASS = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";
const CACHE_TTL = 10 * 60_000;
const cache = new Map<string, { at: number; value: unknown }>();
let lastUpstreamRequestAt = 0;
let upstreamQueue: Promise<void> = Promise.resolve();

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function waitForUpstreamSlot() {
  const queued = upstreamQueue.then(async () => {
    const wait = Math.max(0, 1_000 - (Date.now() - lastUpstreamRequestAt));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastUpstreamRequestAt = Date.now();
  });
  upstreamQueue = queued.catch(() => undefined);
  await queued;
}

async function fetchJson(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15_000), headers: { "User-Agent": "Pahunch/1.0 (nearby healthcare discovery)", ...init?.headers } });
  if (!response.ok) throw new Error(`OpenStreetMap service returned ${response.status}`);
  return response.json();
}

export async function POST(request: NextRequest) {
  const user = userForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || user.status !== "active") return jsonError("Please sign in to search nearby centres.", 401);
  if (user.role !== "patient") return jsonError("Nearby centre discovery is available in the patient portal.", 403);
  if (!rateLimit(`nearby:${user.id}`, 6, 60_000)) return jsonError("Please wait a moment before searching again.", 429);

  const body = (await request.json().catch(() => null)) as { lat?: unknown; lng?: unknown; area?: unknown; radiusKm?: unknown } | null;
  if (!body) return jsonError("Enter an area or use your current location.", 400);

  let lat: number;
  let lng: number;
  let areaLabel: string;
  if (typeof body.area === "string") {
    const area = body.area.trim();
    if (area.length < 2 || area.length > 120) return jsonError("Enter an area between 2 and 120 characters.", 400);
    const key = `geocode:${area.toLocaleLowerCase()}`;
    let places = cache.get(key)?.value as ReturnType<typeof parseNominatimResults> | undefined;
    if (!places || Date.now() - cache.get(key)!.at > CACHE_TTL) {
      try {
        await waitForUpstreamSlot();
        const url = new URL(NOMINATIM);
        url.searchParams.set("q", area);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("limit", "1");
        const items = (await fetchJson(url.toString())) as RawNominatimItem[];
        places = parseNominatimResults(items);
        cache.set(key, { at: Date.now(), value: places });
      } catch {
        return jsonError("Area search is temporarily unavailable. Please try again later or use your location.", 503);
      }
    }
    if (!places.length) return jsonError("We could not find that area. Try a nearby town or district name.", 404);
    ({ lat, lng } = places[0]);
    areaLabel = places[0].displayName;
  } else {
    if (typeof body.lat !== "number" || typeof body.lng !== "number" || !Number.isFinite(body.lat) || !Number.isFinite(body.lng) || Math.abs(body.lat) > 90 || Math.abs(body.lng) > 180) {
      return jsonError("Location coordinates are invalid.", 400);
    }
    lat = body.lat;
    lng = body.lng;
    areaLabel = "your selected location";
  }

  const radiusKm = typeof body.radiusKm === "number" && Number.isFinite(body.radiusKm) ? Math.max(1, Math.min(25, body.radiusKm)) : 15;
  const radiusMeters = radiusKm * 1000;
  const key = `overpass:${lat.toFixed(5)}:${lng.toFixed(5)}:${radiusMeters}`;
  let listings = cache.get(key)?.value as ReturnType<typeof parseOverpassElements> | undefined;
  if (!listings || Date.now() - cache.get(key)!.at > CACHE_TTL) {
    try {
      await waitForUpstreamSlot();
      const payload = new URLSearchParams({ data: overpassQueryForNearby(lat, lng, radiusMeters) });
      const result = (await fetchJson(OVERPASS, { method: "POST", body: payload, headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" } })) as { elements?: RawOverpassElement[] };
      listings = parseOverpassElements(Array.isArray(result.elements) ? result.elements : [], { lat, lng });
      cache.set(key, { at: Date.now(), value: listings });
    } catch {
      return jsonError("Live OpenStreetMap discovery is temporarily unavailable. Pahunch-verified centres are still shown separately.", 503);
    }
  }

  return NextResponse.json({ center: { lat, lng }, areaLabel, listings }, { headers: { "Cache-Control": "private, max-age=60" } });
}

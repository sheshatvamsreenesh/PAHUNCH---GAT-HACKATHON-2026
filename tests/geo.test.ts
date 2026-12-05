import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { googleMapsUrl, haversineKm, overpassQueryForNearby, parseOverpassElements, parseNominatimResults } from "../src/lib/geo.ts";

describe("Workstream 1: geographic discovery", () => {
  it("calculates geographic distance and builds Google Maps direction links from coordinates", () => {
    assert.equal(haversineKm({ lat: 26.12, lng: 85.36 }, { lat: 26.12, lng: 85.36 }), 0);
    assert.match(googleMapsUrl({ lat: 26.12, lng: 85.36 }), /google\.com\/maps\/search/);
    assert.match(googleMapsUrl({ lat: 26.12, lng: 85.36 }, { lat: 26.1, lng: 85.3 }), /google\.com\/maps\/dir/);
  });

  it("queries healthcare and laboratory features using actual coordinates and a bounded radius", () => {
    const query = overpassQueryForNearby(26.12, 85.36, 500_000);
    assert.match(query, /healthcare/);
    assert.match(query, /amenity/);
    assert.match(query, /around:25000,26\.12000,85\.36000/);
  });

  it("keeps external records unverified and does not invent price, rating, trust, booking or availability", () => {
    const results = parseOverpassElements([
      { type: "node", id: 3, lat: 26.121, lon: 85.361, tags: { name: "Example Lab", healthcare: "laboratory" } },
      { type: "node", id: 3, lat: 26.121, lon: 85.361, tags: { name: "Duplicate" } },
      { type: "way", id: 4, center: { lat: 26.13, lon: 85.37 }, tags: { amenity: "clinic", name: "Clinic" } },
      { type: "node", id: 5, lat: 26.1, lon: 85.35, tags: { amenity: "hospital" } },
    ], { lat: 26.12, lng: 85.36 });
    assert.equal(results.length, 2);
    assert.equal(results[0].verifiedByPahunch, false);
    assert.equal(results[0].source, "openstreetmap");
    assert.equal("price" in results[0], false);
    assert.equal("trustScore" in results[0], false);
    assert.equal("availability" in results[0], false);
    assert.equal("booking" in results[0], false);
    assert.match(results[0].osmUrl, /openstreetmap\.org\/node\/3/);
  });

  it("accepts valid manual geocoding results and ignores invalid coordinate data", () => {
    const places = parseNominatimResults([
      { place_id: 1, display_name: "Muzaffarpur, Bihar, India", lat: "26.12", lon: "85.36", type: "city" },
      { place_id: 2, display_name: "Invalid", lat: "north", lon: "east" },
    ]);
    assert.equal(places.length, 1);
    assert.deepEqual({ lat: places[0].lat, lng: places[0].lng }, { lat: 26.12, lng: 85.36 });
  });
});

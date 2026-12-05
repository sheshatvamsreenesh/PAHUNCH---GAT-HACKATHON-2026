/**
 * Approximate city-centre coordinates for map centring only (rounded, public knowledge).
 * These are NOT facility locations.
 */
export interface City {
  name: string;
  lat: number;
  lng: number;
  aliases: string[];
}

export const MAJOR_CITIES: City[] = [
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946, aliases: ["bangalore", "bengaluru"] },
  { name: "Mumbai", lat: 19.076, lng: 72.8777, aliases: ["mumbai", "bombay"] },
  { name: "New Delhi", lat: 28.6139, lng: 77.209, aliases: ["new delhi", "delhi"] },
  { name: "Chennai", lat: 13.0827, lng: 80.2707, aliases: ["chennai", "madras"] },
  { name: "Hyderabad", lat: 17.385, lng: 78.4867, aliases: ["hyderabad"] },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639, aliases: ["kolkata", "calcutta"] },
  { name: "Pune", lat: 18.5204, lng: 73.8567, aliases: ["pune", "poona"] },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714, aliases: ["ahmedabad"] },
  { name: "Jaipur", lat: 26.9124, lng: 75.7873, aliases: ["jaipur"] },
  { name: "Lucknow", lat: 26.8467, lng: 80.9462, aliases: ["lucknow"] },
  { name: "Patna", lat: 25.5941, lng: 85.1376, aliases: ["patna"] },
  { name: "Muzaffarpur", lat: 26.1209, lng: 85.3647, aliases: ["muzaffarpur"] },
];

/** Matches "Bengaluru", "bangalore, karnataka", etc. */
export function findCity(text: string): City | undefined {
  const t = text.trim().toLowerCase().split(",")[0].trim();
  return MAJOR_CITIES.find((c) => c.aliases.includes(t));
}

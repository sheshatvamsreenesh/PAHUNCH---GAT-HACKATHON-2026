"use client";

import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";

export interface GeoMapPin {
  id: string;
  label: string;
  lat: number;
  lng: number;
  kind: "verified" | "external" | "you" | "demo";
  selected?: boolean;
}

export function LeafletMap({ pins, center, onSelect, className = "" }: {
  pins: GeoMapPin[];
  center?: { lat: number; lng: number };
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const [tilesUnavailable, setTilesUnavailable] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const markerLayerRef = useRef<Leaflet.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    let disposed = false;
    let map: Leaflet.Map | undefined;
    void import("leaflet").then((L) => {
      if (disposed || !elementRef.current) return;
      map = L.map(elementRef.current, { scrollWheelZoom: true, zoomControl: true }).setView([26.12, 85.36], 9);
      const tiles = L.tileLayer(process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);
      tiles.on("tileerror", () => setTilesUnavailable(true));
      tiles.on("tileload", () => setTilesUnavailable(false));
      mapRef.current = map;
      markerLayerRef.current = L.layerGroup().addTo(map);
      window.setTimeout(() => map?.invalidateSize(), 0);
    }).catch(() => undefined);
    return () => {
      disposed = true;
      map?.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((L) => {
      if (cancelled || !mapRef.current || !markerLayerRef.current) return;
      const map = mapRef.current;
      const layer = markerLayerRef.current;
      layer.clearLayers();
      for (const pin of pins) {
        if (!Number.isFinite(pin.lat) || !Number.isFinite(pin.lng)) continue;
        const colour = pin.kind === "you" ? "#172b3a" : pin.kind === "external" ? "#b45309" : pin.kind === "demo" ? "#7c3aed" : "#0f766e";
        const marker = L.circleMarker([pin.lat, pin.lng], {
          radius: pin.selected ? 9 : pin.kind === "you" ? 7 : 6,
          color: "#fffdf7", weight: 2, fillColor: colour, fillOpacity: 1,
        }).bindTooltip(pin.label, { direction: "top", offset: [0, -6] });
        if (pin.kind !== "you") marker.on("click", () => onSelectRef.current?.(pin.id));
        marker.addTo(layer);
      }
      if (center) map.setView([center.lat, center.lng], 12);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [pins, center]);

  return (
    <div className="relative">
      <div ref={elementRef} className={`h-[360px] w-full overflow-hidden border border-line bg-panel sm:h-[430px] ${className}`} role="application" aria-label="Map of Pahunch and external healthcare facilities" />
      {tilesUnavailable && <p role="status" className="absolute left-2 right-2 top-2 z-[1000] bg-paper/95 p-2 text-xs text-ink shadow">OpenStreetMap tiles are unavailable right now. The centre lists remain available below.</p>}
    </div>
  );
}

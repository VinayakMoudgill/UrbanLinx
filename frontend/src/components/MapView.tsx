"use client";

import { useEffect, useRef } from "react";
import type L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface MapMarker {
  id: number | string;
  lat: number;
  lng: number;
  label: string;
  href?: string;
  emoji?: string;
}

const DEFAULT_CENTER: [number, number] = [30.3398, 76.3869]; // Patiala

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const pinHtml = (emoji?: string) => `
  <div style="position:relative;width:36px;height:44px">
    <svg viewBox="0 0 36 44" width="36" height="44" style="position:absolute;inset:0;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))">
      <path d="M18 0C8.6 0 1 7.5 1 16.8c0 11.6 14.6 25.6 15.3 26.2a2.4 2.4 0 0 0 3.4 0C20.4 42.4 35 28.4 35 16.8 35 7.5 27.4 0 18 0z" fill="#2d6849"/>
      <circle cx="18" cy="17" r="11" fill="#fff"/>
    </svg>
    <div style="position:absolute;left:0;top:6px;width:36px;text-align:center;font-size:15px;line-height:22px">${escapeHtml(emoji || "📍")}</div>
  </div>`;

export default function MapView({
  markers,
  center,
  zoom = 13,
  height = 320,
  onPick,
  picked,
}: {
  markers: MapMarker[];
  center?: [number, number];
  zoom?: number;
  height?: number;
  onPick?: (lat: number, lng: number) => void;
  picked?: [number, number] | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const markerLayer = useRef<L.LayerGroup | null>(null);
  const pickMarker = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const Lmod = (await import("leaflet")).default;
      if (cancelled || !container.current || mapRef.current) return;
      leafletRef.current = Lmod;

      const first = markers[0];
      const c: [number, number] = center || picked || (first ? [first.lat, first.lng] : DEFAULT_CENTER);

      const map = Lmod.map(container.current, { center: c, zoom, scrollWheelZoom: false });
      Lmod.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      markerLayer.current = Lmod.layerGroup().addTo(map);
      mapRef.current = map;

      if (onPickRef.current) {
        map.getContainer().style.cursor = "crosshair";
        map.on("click", (e: L.LeafletMouseEvent) => onPickRef.current?.(e.latlng.lat, e.latlng.lng));
      }
      setTimeout(() => map.invalidateSize(), 50);
      renderMarkers();
      renderPicked();
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderMarkers = () => {
    const Lmod = leafletRef.current;
    const map = mapRef.current;
    const layer = markerLayer.current;
    if (!Lmod || !map || !layer) return;
    layer.clearLayers();
    markers.forEach((m) => {
      const icon = Lmod.divIcon({ html: pinHtml(m.emoji), className: "", iconSize: [36, 44], iconAnchor: [18, 44], popupAnchor: [0, -40] });
      const mk = Lmod.marker([m.lat, m.lng], { icon }).addTo(layer);
      mk.bindPopup(
        m.href
          ? `<a href="${escapeHtml(m.href)}" style="font-weight:600;color:#2d6849">${escapeHtml(m.label)}</a>`
          : `<strong>${escapeHtml(m.label)}</strong>`
      );
    });
    if (markers.length > 1) {
      map.fitBounds(Lmod.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number])), { padding: [40, 40], maxZoom: 15 });
    } else if (markers.length === 1 && !onPick) {
      map.setView([markers[0].lat, markers[0].lng], zoom);
    }
  };

  const renderPicked = () => {
    const Lmod = leafletRef.current;
    const map = mapRef.current;
    if (!Lmod || !map) return;
    if (!picked) {
      pickMarker.current?.remove();
      pickMarker.current = null;
      return;
    }
    const icon = Lmod.divIcon({ html: pinHtml("🏪"), className: "", iconSize: [36, 44], iconAnchor: [18, 44] });
    if (pickMarker.current) pickMarker.current.setLatLng(picked);
    else {
      pickMarker.current = Lmod.marker(picked, { icon, draggable: true }).addTo(map);
      pickMarker.current.on("dragend", (e) => {
        const p = (e.target as L.Marker).getLatLng();
        onPickRef.current?.(p.lat, p.lng);
      });
    }
  };

  useEffect(renderMarkers, [markers]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(renderPicked, [picked]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={container} style={{ height }} className="z-0 w-full overflow-hidden rounded-xl border border-slate-200" />;
}

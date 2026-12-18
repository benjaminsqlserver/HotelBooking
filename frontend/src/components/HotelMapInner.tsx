"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { Hotel } from "@/lib/api";
import { money } from "@/lib/format";

function pin(label: string, active: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="price-pin${active ? " active" : ""}">${label}</div>`,
    iconSize: [70, 28],
    iconAnchor: [35, 28],
  });
}

function FitBounds({ hotels }: { hotels: Hotel[] }) {
  const map = useMap();
  useEffect(() => {
    if (!hotels.length) return;
    if (hotels.length === 1) { map.setView([hotels[0].latitude, hotels[0].longitude], 14); return; }
    map.fitBounds(L.latLngBounds(hotels.map((h) => [h.latitude, h.longitude] as [number, number])), { padding: [40, 40] });
  }, [hotels, map]);
  return null;
}

export default function HotelMapInner({ hotels, activeId, onSelect, query = "" }: {
  hotels: Hotel[]; activeId?: number | null; onSelect?: (id: number) => void; query?: string;
}) {
  return (
    <MapContainer center={[30, 10]} zoom={2} scrollWheelZoom className="h-full w-full rounded-2xl" data-testid="hotel-map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds hotels={hotels} />
      {hotels.map((h) => (
        <Marker key={h.id} position={[h.latitude, h.longitude]} icon={pin(money(h.min_price), activeId === h.id)}
          zIndexOffset={activeId === h.id ? 1000 : 0} eventHandlers={{ click: () => onSelect?.(h.id) }}>
          <Popup>
            <div className="min-w-40">
              <strong>{h.name}</strong><br />
              <span>{h.city} · from {money(h.min_price)}</span><br />
              <a href={`/hotels/${h.slug}${query}`}>View hotel →</a>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

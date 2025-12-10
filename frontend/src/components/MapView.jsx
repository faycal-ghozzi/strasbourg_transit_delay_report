import React, { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Popup,
  useMap,
  CircleMarker,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";

function HeatLayer({ heatPoints }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !heatPoints || heatPoints.length === 0) return;

    const pts = heatPoints
      .filter((p) => p[0] != null && p[1] != null)
      .map((p) => [p[1], p[0], p[2] || 1]); // [lat, lon, weight]

    if (pts.length === 0) return;

    const heat = window.L.heatLayer(pts, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [heatPoints, map]);

  return null;
}

function getStopColor(typesString) {
  const t = (typesString || "").toLowerCase();
  if (t.includes("tram")) return "red";
  if (t.includes("bus")) return "blue";
  return "gray";
}

export default function MapView({ stops, heatPoints }) {
  return (
    <MapContainer
      center={[48.5734, 7.7521]}  // Strasbourg center
      zoom={13}
      zoomControl={true}
      style={{ height: "100vh", width: "100%" }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <HeatLayer heatPoints={heatPoints} />

      {stops.map((s) => {
        const color = getStopColor(s.types);
        return (
          <CircleMarker
            key={s.stop_id}
            center={[s.stop_lat, s.stop_lon]}
            radius={6}
            pathOptions={{ color, fillColor: color, fillOpacity: 0.8 }}
          >
            <Popup>
              <strong>{s.stop_id}</strong><br />
              Types: {s.types}<br />
              Retard moyen: {typeof s.mean_delay === "number" ? s.mean_delay.toFixed(1) : "N/A"} min<br />
              Mesures: {s.count}
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}

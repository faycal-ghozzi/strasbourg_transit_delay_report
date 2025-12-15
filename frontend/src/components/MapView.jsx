import React from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import chroma from "chroma-js";
import "leaflet/dist/leaflet.css";

export default function MapView({ choroplethData }) {
  if (!choroplethData || choroplethData.length === 0) {
    return <div style={{ padding: 24 }}>No data to display</div>;
  }

  const delays = choroplethData.map(s => s.mean_delay);
  const min = Math.min(...delays);
  const max = Math.max(...delays);

  const lateScale = chroma.scale(["#3498db", "#b30000"]).domain([1, Math.max(2, max)]);

  const getColor = (delay) => {
    if (delay < -1) {
      return "#b30000";
    } else if (delay <= 1 && delay >= -1) {
      return "#3498db";
    } else {
      return lateScale(delay).hex();
    }
  };

  return (
    <div style={{ height: "100%", width: "100%", position: "relative" }}>
      <MapContainer
        center={[48.5839, 7.7455]}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
          attribution="&copy; OpenTopoMap contributors"
        />
        {choroplethData.map((s, i) => (
          <CircleMarker
            key={i}
            center={[s.stop_lat, s.stop_lon]}
            radius={10}
            fillOpacity={0.8}
            color={getColor(s.mean_delay)}
            fillColor={getColor(s.mean_delay)}
            stroke={false}
          >
            <Tooltip>
              <div>
                <div><b>Route:</b> {s.route_short_name || "N/A"}</div>
                <div><b>Type:</b> {s.type || "N/A"}</div>
                <div><b>Stop ID:</b> {s.stop_id}</div>
                <div><b>Delay:</b> {s.mean_delay.toFixed(2)} min</div>
              </div>
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>

      <div
        style={{
          position: "absolute",
          bottom: 30,
          left: 10,
          background: "rgba(255,255,255,0.9)",
          padding: "8px",
          borderRadius: "4px",
          zIndex: 1000,
          minWidth: 200
        }}
      >
        <div style={{ fontSize: 12, marginBottom: 4 }}>Retard (min):</div>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 4 }}>
          <span style={{ color: "#b30000", fontSize: 12 }}>{min.toFixed(1)}</span>
          <div
            style={{
              width: 30,
              height: 10,
              background: `#b30000`,
              margin: "0 4px"
            }}
          />
          <span style={{ color: "#3498db", fontSize: 12 }}>-1</span>
          <div
            style={{
              width: 40,
              height: 10,
              background: `#3498db`,
              margin: "0 4px"
            }}
          />
          <span style={{ color: "#3498db", fontSize: 12 }}>1</span>
          <div
            style={{
              width: 60,
              height: 10,
              background: `linear-gradient(to right, #3498db, #b30000)`,
              margin: "0 4px"
            }}
          />
          <span style={{ color: "#b30000", fontSize: 12 }}>{max.toFixed(1)}</span>
        </div>
        <div style={{ fontSize: 11 }}>
          <span style={{ color: "#b30000" }}>Red</span>: Trop en avance/retard,&nbsp;
          <span style={{ color: "#3498db" }}>Blue</span>: à l'heure
        </div>
      </div>
    </div>
  );
}
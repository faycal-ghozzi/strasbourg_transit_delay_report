import { MapContainer, TileLayer, CircleMarker, Tooltip, LayersControl } from "react-leaflet";
import chroma from "chroma-js";
import "leaflet/dist/leaflet.css";

export default function ChoroplethMap({ stops }) {
  const delays = stops.map(s => s.mean_delay);
  const min = Math.min(...delays);
  const max = Math.max(...delays);
  const colorScale = chroma.scale(["blue", "red"]).domain([min, max]);

  return (
    <MapContainer center={[48.5839, 7.7455]} zoom={13} style={{ height: "100vh", width: "100%" }}>
      <LayersControl position="topright">
        <LayersControl.BaseLayer checked name="Terrain">
          <TileLayer
            url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenTopoMap contributors"
          />
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name="Simple">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
        </LayersControl.BaseLayer>
      </LayersControl>
      {stops.map((s, i) => (
        <CircleMarker
          key={i}
          center={[s.stop_lat, s.stop_lon]}
          radius={10}
          fillOpacity={0.5}
          color={colorScale(s.mean_delay).hex()}
          fillColor={colorScale(s.mean_delay).hex()}
        >
          <Tooltip>
            Delay: {s.mean_delay.toFixed(2)} min
          </Tooltip>
        </CircleMarker>
      ))}

      <div
        style={{
          position: "absolute",
          bottom: 30,
          left: 10,
          background: "rgba(255,255,255,0.8)",
          padding: "8px",
          borderRadius: "4px",
          zIndex: 1000
        }}
      >
        <div>Delay (min):</div>
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ color: colorScale(min).hex() }}>{min.toFixed(1)}</span>
          <div style={{
            width: 80,
            height: 10,
            background: `linear-gradient(to right, ${colorScale(min).hex()}, ${colorScale(max).hex()})`,
            margin: "0 8px"
          }} />
          <span style={{ color: colorScale(max).hex() }}>{max.toFixed(1)}</span>
        </div>
      </div>
    </MapContainer>
  );
}
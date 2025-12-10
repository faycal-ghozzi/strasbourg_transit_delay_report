import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet.heat";
import { useEffect } from "react";

function HeatLayer({ points }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !points.length) return;

    const latlngs = points.map(p => [p.lat, p.lon, p.weight]);

    const heat = window.L.heatLayer(latlngs, {
      radius: 20,
      blur: 15,
      maxZoom: 17,
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [points, map]);

  return null;
}

export default function Heatmap() {
  const [data, setData] = useState([]);

  useEffect(() => {
    fetch("/api/heatmap")
      .then(res => res.json())
      .then(json => {
        setData(json);
      })
      .catch(err => console.error("Error loading heatmap data", err));
  }, []);

  return (
    <MapContainer
      center={[48.5734, 7.7521]} // Strasbourg
      zoom={13}
      style={{ height: "100vh", width: "100%" }}
    >
      {/* OPENSTREETMAP TILE LAYER */}
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <HeatLayer points={data} />
    </MapContainer>
  );
}

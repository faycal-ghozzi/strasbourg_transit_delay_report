import React, { useEffect, useState } from 'react'
import axios from 'axios'
import MapView from './components/MapView'
import Sidebar from './components/Sidebar'
import Charts from './components/Charts'

// Detect backend URL:
// - use VITE_API_BASE if defined
// - otherwise assume same host on port 8000
const API_BASE =
  import.meta.env.VITE_API_BASE ||
  `${window.location.protocol}//${window.location.hostname}:8000`

export default function App() {
  const [stops, setStops] = useState([])
  const [heatPoints, setHeatPoints] = useState([])
  const [types, setTypes] = useState([])
  const [selectedTypes, setSelectedTypes] = useState([])
  const [hourRange, setHourRange] = useState([4,22])
  const [globalStats, setGlobalStats] = useState(null)
  const [hourStats, setHourStats] = useState([])

  // Load types only once
  useEffect(() => {
    axios
      .get(`${API_BASE}/stops`)
      .then(r => {
        const t = new Set()
        r.data.forEach(s => {
          if (s.types) s.types.split(',').forEach(x => t.add(x))
        })
        const allTypes = Array.from(t)
        setTypes(allTypes)
        setSelectedTypes(allTypes)
      })
      .catch(err => {
        console.error('Error fetching /stops for types:', err)
      })
  }, [])

  // Refetch all data whenever filters change
  useEffect(() => {
    const params = {
      types: selectedTypes.join(','),
      hour_min: hourRange[0],
      hour_max: hourRange[1]
    }

    axios
      .get(`${API_BASE}/stops`, { params })
      .then(r => setStops(r.data))
      .catch(err => console.error('Error fetching /stops:', err))

    axios
      .get(`${API_BASE}/heatmap`, { params })
      .then(r => setHeatPoints(r.data.points))
      .catch(err => console.error('Error fetching /heatmap:', err))

    axios
      .get(`${API_BASE}/stats/global`, { params })
      .then(r => setGlobalStats(r.data))
      .catch(err => console.error('Error fetching /stats/global:', err))

    axios
      .get(`${API_BASE}/stats/by-hour`, { params })
      .then(r => setHourStats(r.data))
      .catch(err => console.error('Error fetching /stats/by-hour:', err))
  }, [selectedTypes, hourRange])

  return (
    <div className="app">
      <div className="sidebar">
        <Sidebar
          types={types}
          selectedTypes={selectedTypes}
          setSelectedTypes={setSelectedTypes}
          hourRange={hourRange}
          setHourRange={setHourRange}
          globalStats={globalStats}
        />
        <Charts hourStats={hourStats} />
      </div>
      <div className="mapcontainer">
        <MapView
          stops={stops}
          heatPoints={heatPoints}
        />
      </div>
    </div>
  )
}

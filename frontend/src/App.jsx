import React, { useEffect, useState } from 'react'
import axios from 'axios'
import MapView from './components/MapView'
import Sidebar from './components/Sidebar'
import Charts from './components/Charts'
import GtfsUploadModal from './components/GtfsUploadModal'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, LinearProgress } from '@mui/material'

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  `${window.location.protocol}//${window.location.hostname}:8000`

export default function App() {
  const [stops, setStops] = useState([])
  const [choroplethData, setChoroplethData] = useState([])
  const [types, setTypes] = useState([])
  const [selectedTypes, setSelectedTypes] = useState([])
  const [hourRange, setHourRange] = useState([4,22])
  const [globalStats, setGlobalStats] = useState(null)
  const [hourStats, setHourStats] = useState([])
  const [uploadModal, setUploadModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [delayFilter, setDelayFilter] = useState("all")
  const [importing, setImporting] = useState(false)
  const [importDone, setImportDone] = useState(false)
  const [importError, setImportError] = useState(null)

  const filteredChoroplethData = choroplethData.filter(s => {
    if (delayFilter === "early") return s.mean_delay < -1;
    if (delayFilter === "on_time") return s.mean_delay >= -1 && s.mean_delay <= 1;
    if (delayFilter === "late") return s.mean_delay > 1;
    return true;
  });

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
        console.error(err)
      })
  }, [])

  useEffect(() => {
    applyFilters()
  }, [])

  const applyFilters = () => {
    setLoading(true)
    const params = {
      types: selectedTypes.join(','),
      hour_min: hourRange[0],
      hour_max: hourRange[1]
    }

    Promise.all([
      axios.get(`${API_BASE}/stops`, { params }),
      axios.get(`${API_BASE}/choropleth`, { params }),
      axios.get(`${API_BASE}/stats/global`, { params }),
      axios.get(`${API_BASE}/stats/by-hour`, { params })
    ])
      .then(([stopsRes, choroplethRes, globalStatsRes, hourStatsRes]) => {
        setStops(stopsRes.data)
        setChoroplethData(choroplethRes.data)
        setGlobalStats(globalStatsRes.data)
        setHourStats(hourStatsRes.data)
      })
      .catch(err => {
        setStops([])
        setChoroplethData([])
        setGlobalStats(null)
        setHourStats([])
      })
      .finally(() => setLoading(false))
  }

  const handleOpenUploadModal = () => setUploadModal(true)
  const handleCloseUploadModal = () => setUploadModal(false)

  const handleUploadFiles = async (files) => {
    setImporting(true)
    setImportDone(false)
    setImportError(null)
    const formData = new FormData()
    files.forEach(file => {
      formData.append('files', file)
    })
    try {
      await axios.post(`${API_BASE}/import-record`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
        }
      })
      setImportDone(true)
      setUploadModal(false)
      applyFilters()
    } catch (err) {
      setImportError("Erreur lors de l'import.")
    } finally {
      setImporting(false)
    }
  }

  const noData = !loading && (!choroplethData || choroplethData.length === 0)

  return (
    <div className="app">
      {loading && (
        <div className="loading-modal">
          <div className="spinner" />
          <div>Loading data...</div>
        </div>
      )}
      {importing && (
        <div className="loading-modal">
          <LinearProgress style={{ width: 200, marginBottom: 16 }} />
          <div>Importation en cours...</div>
        </div>
      )}
      <Dialog open={importDone} onClose={() => setImportDone(false)}>
        <DialogTitle>Import terminé</DialogTitle>
        <DialogContent>Les fichiers ont été importés avec succès.</DialogContent>
        <DialogActions>
          <Button onClick={() => setImportDone(false)} autoFocus>OK</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!importError} onClose={() => setImportError(null)}>
        <DialogTitle>Erreur</DialogTitle>
        <DialogContent>{importError}</DialogContent>
        <DialogActions>
          <Button onClick={() => setImportError(null)} autoFocus>OK</Button>
        </DialogActions>
      </Dialog>
      {noData ? (
        <div style={{ maxWidth: 400, margin: "80px auto", textAlign: "center" }}>
          <h2>Rapport ponctualité CTS</h2>
          <Button
            variant='outlined'
            size='large'
            onClick={handleOpenUploadModal}
            style={{ marginTop: 32 }}
          >
            Importer les rapports GTFS
          </Button>
        </div>
      ) : (
        <>
          <div className="sidebar">
            <Sidebar
              types={types}
              selectedTypes={selectedTypes}
              setSelectedTypes={setSelectedTypes}
              hourRange={hourRange}
              setHourRange={setHourRange}
              globalStats={globalStats}
              onImportGtfs={handleOpenUploadModal}
              delayFilter={delayFilter}
              setDelayFilter={setDelayFilter}
              onApply={applyFilters}
            />
            <Charts hourStats={hourStats} />
          </div>
          <div className="mapcontainer">
            <MapView
              stops={stops}
              choroplethData={filteredChoroplethData}
            />
          </div>
        </>
      )}
      <GtfsUploadModal
        open={uploadModal}
        onClose={handleCloseUploadModal}
        onUpload={handleUploadFiles}
      />
    </div>
  )
}
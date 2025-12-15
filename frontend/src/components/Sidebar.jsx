import React, { useState } from 'react'
import { Typography, Slider, Button, FormControl, InputLabel, Select, MenuItem } from '@mui/material'

export default function Sidebar({
  types = [],
  selectedTypes = [],
  setSelectedTypes,
  hourRange = [4,22],
  setHourRange,
  globalStats = null,
  onImportGtfs,
  delayFilter,
  setDelayFilter,
  onApply
}) {
  const [localTypes, setLocalTypes] = useState(selectedTypes);
  const [localHourRange, setLocalHourRange] = useState(hourRange);
  const [localDelayFilter, setLocalDelayFilter] = useState(delayFilter);

  const handleTypeChange = (e) => {
    const value = e.target.value;
    if (value === "all") {
      setLocalTypes(types);
    } else {
      setLocalTypes([value]);
    }
  };

  const handleApply = () => {
    setSelectedTypes(localTypes);
    setHourRange(localHourRange);
    setDelayFilter(localDelayFilter);
    onApply();
  };

  return (
    <div>
      <div className="card">
        <Typography variant="h6">Rapport ponctualité CTS</Typography>
      </div>
      <div className="card">
        {onImportGtfs && (
          <div style={{marginTop:8}}>
            <Button variant='outlined' size='small' onClick={onImportGtfs}>
              Importer les rapports GTFS
            </Button>
          </div>
        )}
      </div>
      <div className="card">
        {globalStats && (
          <div style={{marginTop:8}}>
            <div>Nombre des mesures: {globalStats.total_measures}</div>
            <div>Retard moyen: {globalStats.mean_delay_min.toFixed(2)} min</div>
            <div>Retard médian: {globalStats.median_delay_min.toFixed(2)} min</div>
          </div>
        )}
      </div>

      <div className="card">
        <Typography variant="subtitle1">Filtres</Typography>
        <div style={{marginTop:8}}>
          <Typography variant="body2">Heure (04 - 22)</Typography>
          <Slider
            value={localHourRange}
            onChange={(e, newValue) => setLocalHourRange(newValue)}
            valueLabelDisplay="auto"
            min={4}
            max={22}
          />
        </div>

        <div style={{marginTop:12}}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel id="type-filter-label">Type</InputLabel>
            <Select
              labelId="type-filter-label"
              value={
                localTypes.length === 0 || localTypes.length === types.length
                  ? "all"
                  : localTypes[0]
              }
              label="Type de transport"
              onChange={handleTypeChange}
              style={{ background: "#fff" }}
            >
              <MenuItem value="all">Tous</MenuItem>
              {types.map(t => (
                <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>

        <div style={{marginTop:12}}>
          <FormControl fullWidth size="small" variant="outlined">
            <InputLabel id="delay-filter-label">Filtrer par ponctualité</InputLabel>
            <Select
              labelId="delay-filter-label"
              value={localDelayFilter}
              label="Filtrer par ponctualité"
              onChange={e => setLocalDelayFilter(e.target.value)}
              style={{ background: "#fff" }}
            >
              <MenuItem value="all">Tous</MenuItem>
              <MenuItem value="early">Trop en avance</MenuItem>
              <MenuItem value="on_time">Ponctuelles</MenuItem>
              <MenuItem value="late">Retard</MenuItem>
            </Select>
          </FormControl>
        </div>
        <div style={{marginTop:16}}>
          <Button
            variant="contained"
            color="primary"
            fullWidth
            onClick={handleApply}
            style={{ fontWeight: 600, letterSpacing: 1 }}
          >
            Appliquer
          </Button>
        </div>
      </div>
    </div>
  )
}
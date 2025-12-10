import React from 'react'
import { Box, Typography, Checkbox, FormControlLabel, Slider } from '@mui/material'

export default function Sidebar({
  types = [],
  selectedTypes = [],
  setSelectedTypes,
  hourRange = [4,22],
  setHourRange,
  globalStats = null
}) {
  const toggleType = (t) => {
    if (selectedTypes.includes(t)) {
      setSelectedTypes(selectedTypes.filter(x => x !== t))
    } else {
      setSelectedTypes([...selectedTypes, t])
    }
  }

  return (
    <div>
      <div className="card">
        <Typography variant="h6">Rapport — Strasbourg</Typography>
        {globalStats && (
          <div style={{marginTop:8}}>
            <div>Total mesures: {globalStats.total_measures}</div>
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
            value={hourRange}
            onChange={(e, newValue) => setHourRange(newValue)}
            valueLabelDisplay="auto"
            min={4}
            max={22}
          />
        </div>

        <div style={{marginTop:12}}>
          <Typography variant="body2">Types</Typography>
          {types.map(t => (
            <FormControlLabel
              key={t}
              control={<Checkbox checked={selectedTypes.includes(t)} onChange={() => toggleType(t)} />}
              label={t}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

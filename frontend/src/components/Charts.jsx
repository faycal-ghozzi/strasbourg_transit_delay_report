import React from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

export default function Charts({ hourStats = [] }) {
  const data = hourStats.map(h => ({ heure: `${h.heure}:00`, mean: Number(h.mean_delay.toFixed(2) || 0), count: h.count }))

  return (
    <div className="card">
      <h3>Retard moyen par heure</h3>
      <div style={{width:'100%', height:180}}>
        <ResponsiveContainer>
          <LineChart data={data}>
            <XAxis dataKey="heure" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="mean" stroke="#8884d8" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h3 style={{marginTop:12}}>Nombre de mesures par heure</h3>
      <div style={{width:'100%', height:160}}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <XAxis dataKey="heure" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" fill="#82ca9d" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

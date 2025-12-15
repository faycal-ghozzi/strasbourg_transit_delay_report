import React, { useRef, useState } from 'react'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material'

export default function GtfsUploadModal({ open, onClose, onUpload }) {
  const fileInputRef = useRef(null)
  const [selectedFiles, setSelectedFiles] = useState([])

  const handleFileChange = (e) => {
    setSelectedFiles(Array.from(e.target.files))
  }

  const handleUpload = () => {
    if (selectedFiles.length > 0) {
      onUpload(selectedFiles)
      setSelectedFiles([])
    }
  }

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Importer des rapports GTFS</DialogTitle>
      <DialogContent>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <Button
          variant="outlined"
          color="primary"
          fullWidth
          onClick={() => fileInputRef.current.click()}
          style={{ marginBottom: 16, fontWeight: 600, letterSpacing: 1 }}
        >
          Sélectionner des fichiers
        </Button>
        <div style={{ minHeight: 24, marginBottom: 8 }}>
          {selectedFiles.length > 0
            ? selectedFiles.map(f => f.name).join(', ')
            : <span style={{ color: '#888' }}>Aucun fichier sélectionné</span>}
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="secondary" variant="outlined">
          Annuler
        </Button>
        <Button
          onClick={handleUpload}
          color="primary"
          variant="contained"
          disabled={selectedFiles.length === 0}
          style={{ fontWeight: 600, letterSpacing: 1 }}
        >
          Importer
        </Button>
      </DialogActions>
    </Dialog>
  )
}
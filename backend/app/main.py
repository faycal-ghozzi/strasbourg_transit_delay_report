# backend/app/main.py
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from data_loader import load_and_clean
import os
from pathlib import Path
import uvicorn
import pandas as pd
from typing import Optional

app = FastAPI(title="Strasbourg Punctuality API")

# allow frontend (docker stack will map ports)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change in production
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA = {}
# Docker Path
# DATA_DIR = Path(os.getenv("CSV_DATA_DIR", "/data/csv"))
DATA_DIR = Path(os.getenv("CSV_DATA_DIR", "../../data/"))


@app.on_event("startup")
def startup_load():
    global DATA
    print("Loading & cleaning CSV data...")
    try:
        DATA = load_and_clean()
        print("Loaded data: raw rows:", len(DATA['df_raw']))
    except Exception as e:
        print("Error loading data:", e)
        DATA = {}

@app.get("/health")
def health():
    return {"status":"ok"}

@app.get("/stops")
def stops(
    min_count: int = 0,
    types: Optional[str] = Query(None),
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    if not DATA:
        raise HTTPException(status_code=500, detail="Data not loaded")
    stop_agg = DATA['stop_agg']
    df_raw = DATA['df_raw']

    # Filter df_raw by types and hour
    if types:
        type_list = set(types.split(','))
        df_raw = df_raw[df_raw['type'].isin(type_list)]
    if hour_min is not None:
        df_raw = df_raw[df_raw['heure'] >= hour_min]
    if hour_max is not None:
        df_raw = df_raw[df_raw['heure'] <= hour_max]

    # Get filtered stop_ids
    filtered_ids = set(df_raw['stop_id'])
    df = stop_agg[stop_agg['stop_id'].isin(filtered_ids)]

    if min_count > 0:
        df = df[df['count'] >= min_count]
    # convert to list of dicts
    return df.to_dict(orient='records')

@app.get("/stop/{stop_id}")
def stop_detail(stop_id: str):
    """Return aggregated info + recent samples for a stop."""
    if not DATA:
        raise HTTPException(status_code=500, detail="Data not loaded")
    dfraw = DATA['df_raw']
    s = dfraw[dfraw['stop_id'] == stop_id]
    if s.empty:
        raise HTTPException(status_code=404, detail="Stop not found")
    agg = DATA['stop_agg']
    row = agg[agg['stop_id'] == stop_id].to_dict(orient='records')
    samples = s.sort_values('heure').to_dict(orient='records')[:200]
    return {'agg': row[0] if row else None, 'samples': samples}

@app.get("/heatmap")
def heatmap(
    limit: int = 10000,
    types: Optional[str] = Query(None),
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    if not DATA:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA['df_raw']

    if types:
        type_list = set(types.split(','))
        df = df[df['type'].isin(type_list)]
    if hour_min is not None:
        df = df[df['heure'] >= hour_min]
    if hour_max is not None:
        df = df[df['heure'] <= hour_max]

    pts = df[['stop_lon','stop_lat','retard_min_pos']].dropna().values.tolist()[:limit]
    return {"points": pts}

@app.get("/stats/global")
def stats_global(
    types: str = Query(None),
    hour_min: int = Query(None),
    hour_max: int = Query(None)
):
    if not DATA:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA['df_raw']

    # Filter by types
    if types:
        type_list = set(types.split(','))
        df = df[df['type'].isin(type_list)]

    # Filter by hour
    if hour_min is not None:
        df = df[df['heure'] >= hour_min]
    if hour_max is not None:
        df = df[df['heure'] <= hour_max]

    return {
        "total_measures": len(df),
        "mean_delay_min": float(df['ponctuality_min'].mean()) if len(df) else 0,
        "median_delay_min": float(df['ponctuality_min'].median()) if len(df) else 0,
        "std_delay_min": float(df['ponctuality_min'].std()) if len(df) else 0
    }

@app.get("/stats/by-type")
def stats_by_type():
    if not DATA:
        raise HTTPException(status_code=500, detail="Data not loaded")
    return DATA['type_agg'].to_dict(orient='records')

@app.get("/stats/by-hour")
def stats_by_hour(
    types: str = Query(None),
    hour_min: int = Query(None),
    hour_max: int = Query(None)
):
    if not DATA:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA['df_raw']

    # Filter by types
    if types:
        type_list = set(types.split(','))
        df = df[df['type'].isin(type_list)]

    # Filter by hour
    if hour_min is not None:
        df = df[df['heure'] >= hour_min]
    if hour_max is not None:
        df = df[df['heure'] <= hour_max]

    hour_agg = (
        df.groupby('heure')
        .agg(count=('ponctuality_min', 'count'), mean_delay=('ponctuality_min','mean'))
        .reset_index()
        .sort_values('heure')
    )
    return hour_agg.to_dict(orient='records')


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

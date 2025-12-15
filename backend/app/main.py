# backend/app/main.py
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from data_loader import load_and_clean, load_data_from_db
import uvicorn
from typing import List, Optional
from sqlalchemy import func
from models import GtfsRecord
from db import SessionLocal

app = FastAPI(title="Strasbourg Punctuality API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA = None

@app.on_event("startup")
def startup_load():
    global DATA
    print("Loading data...")
    try:
        DATA = load_data_from_db()
        print(f"Loaded data rows: {len(DATA)} & type : {type(DATA)}" )
    except Exception as e:
        print("Error loading data:", e)
        DATA = None

@app.get("/stops")
def stops(
    min_count: int = 0,
    types: Optional[str] = Query(None),
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    if DATA is None:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA.copy()

    if types:
        type_list = set(types.split(','))
        df = df[df['type'].isin(type_list)]
    if hour_min is not None:
        df = df[df['heure'] >= hour_min]
    if hour_max is not None:
        df = df[df['heure'] <= hour_max]

    stop_agg = (
        df.groupby('stop_id')
        .agg(
            stop_lat=('stop_lat', 'first'),
            stop_lon=('stop_lon', 'first'),
            types=('type', lambda x: ','.join(sorted(set(x)))),
            mean_delay=('ponctuality_min', 'mean'),
            median_delay=('ponctuality_min', 'median'),
            min_delay=('ponctuality_min', 'min'),
            max_delay=('ponctuality_min', 'max'),
            count=('ponctuality_min', 'count')
        )
        .reset_index()
    )

    if min_count > 0:
        stop_agg = stop_agg[stop_agg['count'] >= min_count]

    return stop_agg.to_dict(orient='records')

@app.get("/stop/{stop_id}")
def stop_detail(stop_id: str):
    if DATA is None or DATA.empty:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA.copy()
    s = df[df['stop_id'] == stop_id]
    if s.empty:
        raise HTTPException(status_code=404, detail="Stop not found")

    agg = (
        s.agg(
            stop_lat=('stop_lat', 'first'),
            stop_lon=('stop_lon', 'first'),
            types=('type', lambda x: ','.join(sorted(set(x)))),
            mean_delay=('ponctuality_min', 'mean'),
            median_delay=('ponctuality_min', 'median'),
            min_delay=('ponctuality_min', 'min'),
            max_delay=('ponctuality_min', 'max'),
            count=('ponctuality_min', 'count')
        )
        .to_dict()
    )
    samples = s.sort_values('heure').to_dict(orient='records')[:200]
    return {'agg': agg, 'samples': samples}

@app.get("/stats/global")
def stats_global(
    types: Optional[str] = Query(None),
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    if DATA is None or DATA.empty:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA.copy()

    if types:
        type_list = set(types.split(','))
        df = df[df['type'].isin(type_list)]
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
def stats_by_type(
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    if DATA is None or DATA.empty:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA.copy()

    if hour_min is not None:
        df = df[df['heure'] >= hour_min]
    if hour_max is not None:
        df = df[df['heure'] <= hour_max]

    type_agg = (
        df.groupby('type')
        .agg(
            count=('ponctuality_min', 'count'),
            mean_delay=('ponctuality_min', 'mean')
        )
        .reset_index()
    )
    return type_agg.to_dict(orient='records')

@app.get("/stats/by-hour")
def stats_by_hour(
    types: Optional[str] = Query(None),
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    if DATA is None or DATA.empty:
        raise HTTPException(status_code=500, detail="Data not loaded")
    df = DATA.copy()

    if types:
        type_list = set(types.split(','))
        df = df[df['type'].isin(type_list)]
    if hour_min is not None:
        df = df[df['heure'] >= hour_min]
    if hour_max is not None:
        df = df[df['heure'] <= hour_max]

    hour_agg = (
        df.groupby('heure')
        .agg(
            count=('ponctuality_min', 'count'),
            mean_delay=('ponctuality_min', 'mean')
        )
        .reset_index()
        .sort_values('heure')
    )
    return hour_agg.to_dict(orient='records')

@app.get("/choropleth")
def choropleth(
    types: Optional[str] = Query(None),
    hour_min: Optional[int] = Query(None),
    hour_max: Optional[int] = Query(None)
):
    with SessionLocal() as db:
        query = db.query(
            GtfsRecord.stop_id,
            func.min(GtfsRecord.stop_lat).label('stop_lat'),
            func.min(GtfsRecord.stop_lon).label('stop_lon'),
            func.avg(GtfsRecord.ponctuality_min).label('mean_delay'),
            func.min(GtfsRecord.route_short_name).label('route_short_name'),
            func.min(GtfsRecord.type).label('type')
        )
        if types:
            type_list = types.split(',')
            query = query.filter(GtfsRecord.type.in_(type_list))
        if hour_min is not None:
            query = query.filter(GtfsRecord.heure >= hour_min)
        if hour_max is not None:
            query = query.filter(GtfsRecord.heure <= hour_max)
        query = query.group_by(GtfsRecord.stop_id)
        result = query.all()
        return [
            {
                "stop_id": r.stop_id,
                "stop_lat": r.stop_lat,
                "stop_lon": r.stop_lon,
                "mean_delay": r.mean_delay,
                "route_short_name": r.route_short_name,
                "type": r.type
            }
            for r in result
        ]
    
@app.post("/import-record")
async def import_record(files: List[UploadFile] = File(...)):
    try:
        DATA = await load_and_clean(files)
        return {"status": "imported", "files": len(files)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error importing data: {e}")


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

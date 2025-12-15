from io import BytesIO
import pandas as pd

from sqlalchemy import inspect

from db import SessionLocal, engine, Base
from models import GtfsRecord

def safe_hour(v):
    try:
        return int(str(v).split(':')[0])
    except Exception:
        return None

async def load_and_clean(files):    

    dfs = [pd.read_csv(BytesIO((await f.read())), encoding="utf-8") for f in files]
    
    df = pd.concat(dfs, ignore_index=True)

    df = df.dropna(subset=['stop_lat','stop_lon','ponctuality','departure_time_theorique'])
    df['stop_lat'] = pd.to_numeric(df['stop_lat'], errors='coerce')
    df['stop_lon'] = pd.to_numeric(df['stop_lon'], errors='coerce')
    df['ponctuality'] = pd.to_numeric(df['ponctuality'], errors='coerce')

    df = df[(df['ponctuality'] >= -1800) & (df['ponctuality'] <= 3600)]

    df['heure'] = df['departure_time_theorique'].apply(safe_hour)
    df = df.dropna(subset=['heure'])
    df['heure'] = df['heure'].astype(int)

    df = df[(df['heure'] >= 4) & (df['heure'] <= 22)].copy()

    df['ponctuality_min'] = df['ponctuality'] / 60.0
    df['retard_min_pos'] = df['ponctuality_min'].clip(lower=0)

    if 'type' not in df.columns:
        df['type'] = 'unknown'
    
    df_raw = df[[
        'trip_id','route_id','route','type','direction','jour',
        'stop_id','stop_sequence','stop_lat','stop_lon',
        'arrival_time_theorique','departure_time_theorique',
        'arrival_time_reel','departure_time_reel','ponctuality','service_id',
        'route_type','route_short_name','direction_id','heure','ponctuality_min',
        'retard_min_pos'
    ]].copy()

    try:
        persist_to_db(df_raw)
        return {
            'message': f'Loaded & Saved {len(df_raw)} lines to DB'  
        }
    except Exception as e:
        print(f'Error writing data to DB : {e}')

def persist_to_db(df: pd.DataFrame):
    inspector = inspect(engine)
    if not inspector.has_table(GtfsRecord.__tablename__):
        Base.metadata.create_all(bind=engine, tables=[GtfsRecord.__table__])

    df = df.drop_duplicates(subset=['trip_id', 'stop_id', 'departure_time_theorique'])

    with SessionLocal() as db:
        existing = db.query(
            GtfsRecord.trip_id,
            GtfsRecord.stop_id,
            GtfsRecord.departure_time_theorique
        ).all()
        existing_keys = set((t, s, d) for t, s, d in existing)

        new_rows = df[
            ~df.set_index(['trip_id', 'stop_id', 'departure_time_theorique']).index.isin(existing_keys)
        ]

        mappings = [
            {str(k): v for k, v in record.items()}
            for record in new_rows.to_dict(orient="records")
        ]
        if mappings:
            db.bulk_insert_mappings(GtfsRecord.__mapper__, mappings)
            db.commit()

def load_data_from_db() -> pd.DataFrame:
    with SessionLocal() as db:
        records = db.query(GtfsRecord).all()
        df = pd.DataFrame([{
            'trip_id': r.trip_id,
            'route_id': r.route_id,
            'route': r.route,
            'type': r.type,
            'direction': r.direction,
            'jour': r.jour,
            'stop_id': r.stop_id,
            'stop_sequence': r.stop_sequence,
            'stop_lat': r.stop_lat,
            'stop_lon': r.stop_lon,
            'arrival_time_theorique': r.arrival_time_theorique,
            'departure_time_theorique': r.departure_time_theorique,
            'arrival_time_reel': r.arrival_time_reel,
            'departure_time_reel': r.departure_time_reel,
            'ponctuality': r.ponctuality,
            'service_id': r.service_id,
            'route_type': r.route_type,
            'route_short_name': r.route_short_name,
            'direction_id': r.direction_id,
            'heure': r.heure,
            'ponctuality_min': r.ponctuality_min,
            'retard_min_pos': r.retard_min_pos
        } for r in records])
    return df
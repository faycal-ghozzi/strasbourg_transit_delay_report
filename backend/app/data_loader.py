import pandas as pd
from pathlib import Path
from typing import Optional
import numpy as np

DATA_DIR = Path("../../data/")  # mounted by docker-compose; keep path stable

def load_and_clean(csv_pattern="gtfs-comparatif-*.csv"):
    files = sorted(list(DATA_DIR.glob(csv_pattern)))
    if not files:
        raise FileNotFoundError(f"No CSV files found in {DATA_DIR} matching {csv_pattern}")

    dfs = [pd.read_csv(p) for p in files]
    df = pd.concat(dfs, ignore_index=True)

    # basic cleaning
    df = df.dropna(subset=['stop_lat','stop_lon','ponctuality','departure_time_theorique'])
    df['stop_lat'] = pd.to_numeric(df['stop_lat'], errors='coerce')
    df['stop_lon'] = pd.to_numeric(df['stop_lon'], errors='coerce')
    df['ponctuality'] = pd.to_numeric(df['ponctuality'], errors='coerce')
    # keep reasonable range in seconds
    df = df[(df['ponctuality'] >= -1800) & (df['ponctuality'] <= 3600)]

    # Extract hour even for GTFS-style 24:xx
    def safe_hour(v):
        try:
            return int(str(v).split(':')[0])
        except Exception:
            return None

    df['heure'] = df['departure_time_theorique'].apply(safe_hour)
    df = df.dropna(subset=['heure'])
    df['heure'] = df['heure'].astype(int)

    # filter 4..22
    df = df[(df['heure'] >= 4) & (df['heure'] <= 22)].copy()

    # minute-based punctuality and positive "retard"
    df['ponctuality_min'] = df['ponctuality'] / 60.0
    df['retard_min_pos'] = df['ponctuality_min'].clip(lower=0)

    # ensure types present
    if 'type' not in df.columns:
        df['type'] = 'unknown'

    # aggregate by stop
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
        ).reset_index()
    )

    # hourly aggregates (4..22)
    hour_agg = (
        df.groupby('heure')
        .agg(count=('ponctuality_min', 'count'), mean_delay=('ponctuality_min','mean'))
        .reset_index()
        .sort_values('heure')
    )

    # type aggregates
    type_agg = (
        df.groupby('type')
        .agg(count=('ponctuality_min','count'), mean_delay=('ponctuality_min','mean'))
        .reset_index()
    )

    # heatmap points (geojson-like list of [lon, lat, weight])
    heat_points = df[['stop_lon','stop_lat','retard_min_pos']].dropna().values.tolist()

    # keep raw (limited-columns) for endpoints
    df_raw = df[[
        'trip_id','route_id','route','type','direction','jour',
        'stop_id','stop_sequence','stop_lat','stop_lon',
        'arrival_time_theorique','departure_time_theorique',
        'arrival_time_reel','departure_time_reel','ponctuality','service_id',
        'route_type','route_short_name','direction_id','heure','ponctuality_min',
        'retard_min_pos'
    ]].copy()

    return {
        'df_raw': df_raw,
        'stop_agg': stop_agg,
        'hour_agg': hour_agg,
        'type_agg': type_agg,
        'heat_points': heat_points
    }

from sqlalchemy import Column, Integer, String, Float
from db import Base

class GtfsRecord(Base):
    __tablename__ = "gtfs_records"

    id = Column(Integer, primary_key=True, index=True)
    trip_id = Column(String, index=True)
    route_id = Column(String, index=True)
    route = Column(String, index=True)
    type = Column(String, index=True)
    direction = Column(String, index=True)
    jour = Column(String, index=True)
    stop_id = Column(String, index=True)
    stop_sequence = Column(Integer)
    stop_lat = Column(Float)
    stop_lon = Column(Float)
    arrival_time_theorique = Column(String)
    departure_time_theorique = Column(String)
    arrival_time_reel = Column(String)
    departure_time_reel = Column(String)
    ponctuality = Column(Float)
    service_id = Column(String)
    route_type = Column(Integer)
    route_short_name = Column(String)
    direction_id = Column(Integer)
    heure = Column(Integer, index=True)
    ponctuality_min = Column(Float)
    retard_min_pos = Column(Float)
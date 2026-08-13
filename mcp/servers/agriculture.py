import os
import json
from typing import List, Optional, Dict, Any
from mcp.server.fastmcp import FastMCP
import psycopg
from psycopg.rows import dict_row

from db.repositories.base import get_pool

mcp = FastMCP("Agriculture", dependencies=["psycopg", "python-dotenv"])

# Helper function to execute read-only queries
def query_db(sql: str, params: tuple = ()) -> List[Dict[str, Any]]:
    pool = get_pool()
    with pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, params)
            rows = cur.fetchall()
            return rows

def query_one(sql: str, params: tuple = ()) -> Optional[Dict[str, Any]]:
    rows = query_db(sql, params)
    return rows[0] if rows else None

# ==========================================
# RESOURCES
# ==========================================

@mcp.resource("agriculture://schema")
def get_schema() -> str:
    """Return the database schema summary for grounding."""
    return """
    farmers: farmer_id (PK), name, region, created_at
    fields: field_id (PK), farmer_id (FK), field_name, latitude, longitude, area_hectares, soil_type, irrigation_type, created_at
    crop_cycles: cycle_id (PK), field_id (FK), crop, variety, season, sowing_date, harvest_date, expected_yield_tons, actual_yield_tons
    weather_daily: weather_id (PK), field_id (FK), date, temperature_avg, temperature_min, temperature_max, humidity, rainfall_mm, wind_speed, solar_radiation
    soil_measurements: measurement_id (PK), field_id (FK), date, soil_moisture, ph, nitrogen, phosphorus, potassium, organic_matter
    crop_health: health_id (PK), field_id (FK), date, ndvi, ndwi, evi, plant_height, canopy_cover
    irrigation_events: irrigation_id (PK), field_id (FK), date, water_liters, duration_minutes, method
    fertilizer_events: fertilizer_id (PK), field_id (FK), date, fertilizer_type, nitrogen_kg, phosphorus_kg, potassium_kg
    yield_history: yield_id (PK), field_id (FK), crop, season, yield_tons, yield_per_hectare
    """

@mcp.resource("agriculture://crops")
def get_crops() -> str:
    """Return enum of valid crops."""
    rows = query_db("SELECT DISTINCT crop FROM crop_cycles WHERE crop IS NOT NULL")
    crops = [r["crop"] for r in rows]
    return json.dumps(crops)

@mcp.resource("agriculture://soil-types")
def get_soil_types() -> str:
    """Return enum of valid soil types."""
    rows = query_db("SELECT DISTINCT soil_type FROM fields WHERE soil_type IS NOT NULL")
    types = [r["soil_type"] for r in rows]
    return json.dumps(types)

@mcp.resource("agriculture://metrics")
def get_metrics() -> str:
    """Return enum of metric names accepted by compare_fields."""
    metrics = [
        "temperature_avg", "rainfall_mm", "soil_moisture", "ph", 
        "nitrogen", "ndvi", "yield_tons", "water_liters"
    ]
    return json.dumps(metrics)

@mcp.resource("agriculture://field/{field_id}")
def get_cached_field_profile(field_id: str) -> str:
    """Cached latest profile for a field."""
    field = query_one(
        "SELECT f.*, fm.name as farmer_name FROM fields f JOIN farmers fm ON f.farmer_id = fm.farmer_id WHERE f.field_id = %s",
        (field_id,)
    )
    if not field:
        return f"Field {field_id} not found."
    return json.dumps(field, default=str)

# ==========================================
# TOOLS
# ==========================================

@mcp.tool()
def get_field(field_id: str) -> str:
    """Single-row lookup from fields joined to farmers for the farmer name. Raises ValueError if the field doesn't exist."""
    field = query_one(
        "SELECT f.*, fm.name as farmer_name, fm.region FROM fields f JOIN farmers fm ON f.farmer_id = fm.farmer_id WHERE f.field_id = %s",
        (field_id,)
    )
    if not field:
        raise ValueError(f"Field {field_id} not found.")
    return json.dumps(field, default=str)

@mcp.tool()
def list_fields(region: Optional[str] = None, crop: Optional[str] = None, soil_type: Optional[str] = None, limit: int = 100) -> str:
    """Filtered SQL query returning lightweight field summaries."""
    query = """
        SELECT f.field_id, f.field_name, fm.region, f.soil_type, f.area_hectares, cc.crop 
        FROM fields f
        JOIN farmers fm ON f.farmer_id = fm.farmer_id
        LEFT JOIN LATERAL (
            SELECT crop FROM crop_cycles WHERE field_id = f.field_id ORDER BY sowing_date DESC LIMIT 1
        ) cc ON true
        WHERE 1=1
    """
    params = []
    
    if region:
        query += " AND fm.region = %s"
        params.append(region)
    if soil_type:
        query += " AND f.soil_type = %s"
        params.append(soil_type)
    if crop:
        query += " AND cc.crop = %s"
        params.append(crop)
        
    query += " LIMIT %s"
    params.append(limit)
    
    rows = query_db(query, tuple(params))
    return json.dumps(rows, default=str)

@mcp.tool()
def get_crop_history(field_id: str, seasons: int = 5) -> str:
    """Last N crop_cycles rows for the field, most recent first."""
    rows = query_db(
        "SELECT * FROM crop_cycles WHERE field_id = %s ORDER BY sowing_date DESC LIMIT %s",
        (field_id, seasons)
    )
    return json.dumps(rows, default=str)

@mcp.tool()
def get_yield_history(field_id: str, crop: Optional[str] = None) -> str:
    """Rows from yield_history, optionally filtered by crop, ordered oldest to newest."""
    query = "SELECT * FROM yield_history WHERE field_id = %s"
    params = [field_id]
    if crop:
        query += " AND crop = %s"
        params.append(crop)
    query += " ORDER BY season ASC"
    
    rows = query_db(query, tuple(params))
    return json.dumps(rows, default=str)

@mcp.tool()
def get_soil_data(field_id: str, start_date: str, end_date: str) -> str:
    """Ranged query on soil_measurements."""
    rows = query_db(
        "SELECT * FROM soil_measurements WHERE field_id = %s AND date >= %s AND date <= %s ORDER BY date ASC",
        (field_id, start_date, end_date)
    )
    return json.dumps(rows, default=str)

@mcp.tool()
def get_crop_health(field_id: str, start_date: str, end_date: str) -> str:
    """Ranged query on crop_health (NDVI/NDWI/EVI/canopy)."""
    rows = query_db(
        "SELECT * FROM crop_health WHERE field_id = %s AND date >= %s AND date <= %s ORDER BY date ASC",
        (field_id, start_date, end_date)
    )
    return json.dumps(rows, default=str)

@mcp.tool()
def get_irrigation_history(field_id: str, start_date: str, end_date: str) -> str:
    """Ranged query on irrigation_events."""
    rows = query_db(
        "SELECT * FROM irrigation_events WHERE field_id = %s AND date >= %s AND date <= %s ORDER BY date ASC",
        (field_id, start_date, end_date)
    )
    return json.dumps(rows, default=str)

@mcp.tool()
def get_fertilizer_history(field_id: str, start_date: str, end_date: str) -> str:
    """Ranged query on fertilizer_events."""
    rows = query_db(
        "SELECT * FROM fertilizer_events WHERE field_id = %s AND date >= %s AND date <= %s ORDER BY date ASC",
        (field_id, start_date, end_date)
    )
    return json.dumps(rows, default=str)

@mcp.tool()
def get_field_snapshot(field_id: str, date: str) -> str:
    """Convenience aggregator: pulls the *nearest available* row on/before `date` from tables."""
    
    soil = query_one(
        "SELECT * FROM soil_measurements WHERE field_id = %s AND date <= %s ORDER BY date DESC LIMIT 1",
        (field_id, date)
    )
    
    health = query_one(
        "SELECT * FROM crop_health WHERE field_id = %s AND date <= %s ORDER BY date DESC LIMIT 1",
        (field_id, date)
    )
    
    irrigation = query_one(
        "SELECT * FROM irrigation_events WHERE field_id = %s AND date <= %s ORDER BY date DESC LIMIT 1",
        (field_id, date)
    )
    
    fertilizer = query_one(
        "SELECT * FROM fertilizer_events WHERE field_id = %s AND date <= %s ORDER BY date DESC LIMIT 1",
        (field_id, date)
    )
    
    active_crop = query_one(
        "SELECT * FROM crop_cycles WHERE field_id = %s AND sowing_date <= %s ORDER BY sowing_date DESC LIMIT 1",
        (field_id, date)
    )
    
    snapshot = {
        "field_id": field_id,
        "date": date,
        "soil_data": soil,
        "crop_health": health,
        "last_irrigation": irrigation,
        "last_fertilizer": fertilizer,
        "active_crop": active_crop
    }
    return json.dumps(snapshot, default=str)

@mcp.tool()
def compare_fields(field_ids: List[str], metric: str, start_date: str, end_date: str) -> str:
    """Pulls the requested metric's time series for each field_id and returns them side-by-side.
    
    Args:
        field_ids: List of field IDs (e.g. ['F001', 'F002']).
        metric: The metric to compare. Valid options: 'temperature_avg' (or 'average_temperature'), 'rainfall_mm', 'soil_moisture', 'ph', 'nitrogen', 'ndvi', 'yield_tons', 'water_liters'.
        start_date: ISO date string YYYY-MM-DD. (Note: dataset dates span 2024-06-01 to 2024-11-30. For 'last week', use '2024-11-23').
        end_date: ISO date string YYYY-MM-DD. (Note: dataset dates span 2024-06-01 to 2024-11-30. For 'last week', use '2024-11-30').
    """
    valid_metrics = {
        "temperature_avg": "weather_daily",
        "rainfall_mm": "weather_daily",
        "soil_moisture": "soil_measurements",
        "ph": "soil_measurements",
        "nitrogen": "soil_measurements",
        "ndvi": "crop_health",
        "yield_tons": "yield_history",
        "water_liters": "irrigation_events"
    }

    # Map metric aliases to schema column names
    metric_clean = metric.lower().strip().replace("-", "_").replace(" ", "_")
    alias_map = {
        "average_temperature": "temperature_avg",
        "avg_temperature": "temperature_avg",
        "avg_temp": "temperature_avg",
        "temperature": "temperature_avg",
        "temp": "temperature_avg",
        "rainfall": "rainfall_mm",
        "rain": "rainfall_mm",
        "moisture": "soil_moisture",
        "soil_moist": "soil_moisture",
        "yield": "yield_tons",
        "crop_yield": "yield_tons",
        "water": "water_liters",
        "irrigation": "water_liters",
        "crop_health": "ndvi",
    }
    metric_clean = alias_map.get(metric_clean, metric_clean)
    
    if metric_clean not in valid_metrics:
        raise ValueError(f"Invalid metric '{metric}'. Valid options: {list(valid_metrics.keys())}")
        
    table = valid_metrics[metric_clean]
    
    if not field_ids:
        return "{}"
        
    placeholders = ", ".join(["%s"] * len(field_ids))
    
    if table == "yield_history":
        query = f"SELECT field_id, season as date, {metric_clean} as value FROM {table} WHERE field_id IN ({placeholders}) ORDER BY date ASC"
        params = tuple(field_ids)
    else:
        query = f"SELECT field_id, date, {metric_clean} as value FROM {table} WHERE field_id IN ({placeholders}) AND date >= %s AND date <= %s ORDER BY date ASC"
        params = tuple(field_ids) + (start_date, end_date)
        
    rows = query_db(query, params)
    
    # Group by field_id
    result = {fid: [] for fid in field_ids}
    for r in rows:
        result[r["field_id"]].append({"date": r["date"], "value": r["value"]})
        
    return json.dumps(result, default=str)

if __name__ == "__main__":
    mcp.run()

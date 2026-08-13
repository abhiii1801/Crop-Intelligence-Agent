import os
import json
from typing import List, Optional, Dict, Any
from mcp.server.fastmcp import FastMCP
from psycopg.rows import dict_row

import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from db.repositories.base import get_pool

mcp = FastMCP("Crop Intelligence - Agriculture")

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

@mcp.tool()
def get_field(field_id: str) -> str:
    """Single-row lookup from fields joined to farmers for farmer details. Raises ValueError if field not found."""
    field = query_one(
        "SELECT f.*, fm.name as farmer_name, fm.region FROM fields f JOIN farmers fm ON f.farmer_id = fm.farmer_id WHERE f.field_id = %s",
        (field_id,)
    )
    if not field:
        raise ValueError(f"Field {field_id} not found.")
    return json.dumps(field, default=str)

@mcp.tool()
def list_fields(region: Optional[str] = None, crop: Optional[str] = None, soil_type: Optional[str] = None, limit: int = 100) -> str:
    """Filtered SQL query returning field summaries with embedded field area distribution chart."""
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
    
    # Auto-generate chart spec for field areas
    sample_rows = rows[:8]
    chart_spec = {
        "widget": "chart",
        "chart_type": "bar",
        "title": f"Field Area Comparison (ha) - Top {len(sample_rows)} Fields",
        "labels": [r["field_id"] for r in sample_rows],
        "datasets": [{
            "label": "Area (hectares)",
            "data": [float(r.get("area_hectares", 1.0)) for r in sample_rows]
        }],
        "x_axis_label": "Field ID",
        "y_axis_label": "Area (ha)"
    }
    
    result = {
        "fields": rows,
        "chart_spec": chart_spec
    }
    return json.dumps(result, default=str)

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
    """Rows from yield_history, optionally filtered by crop, ordered oldest to newest with embedded yield trend chart."""
    query = "SELECT * FROM yield_history WHERE field_id = %s"
    params = [field_id]
    if crop:
        query += " AND crop = %s"
        params.append(crop)
    query += " ORDER BY season ASC"
    
    rows = query_db(query, tuple(params))
    
    chart_spec = {
        "widget": "chart",
        "chart_type": "bar",
        "title": f"Historical Yield Trend for {field_id} (tons/ha)",
        "labels": [str(r.get("season", "S")) for r in rows],
        "datasets": [{
            "label": "Yield (t/ha)",
            "data": [float(r.get("yield_per_hectare", r.get("yield_tons", 0.0))) for r in rows]
        }],
        "x_axis_label": "Season",
        "y_axis_label": "Yield (t/ha)"
    }
    
    result = {
        "yield_history": rows,
        "chart_spec": chart_spec
    }
    return json.dumps(result, default=str)

@mcp.tool()
def get_soil_data(field_id: str, start_date: str, end_date: str) -> str:
    """Ranged query on soil_measurements (soil moisture, pH, N, P, K, organic matter) with embedded time-series chart."""
    rows = query_db(
        "SELECT * FROM soil_measurements WHERE field_id = %s AND date >= %s AND date <= %s ORDER BY date ASC",
        (field_id, start_date, end_date)
    )
    
    chart_spec = {
        "widget": "chart",
        "chart_type": "line",
        "title": f"Soil Telemetry Trend for {field_id} ({start_date} to {end_date})",
        "labels": [str(r.get("date", "")) for r in rows],
        "datasets": [
            {"label": "Soil Moisture (%)", "data": [float(r.get("soil_moisture", 0.0)) for r in rows]},
            {"label": "Nitrogen (mg/kg)", "data": [float(r.get("nitrogen", 0.0)) for r in rows]}
        ],
        "x_axis_label": "Date",
        "y_axis_label": "Value"
    }
    
    result = {
        "soil_measurements": rows,
        "chart_spec": chart_spec
    }
    return json.dumps(result, default=str)

@mcp.tool()
def get_crop_health(field_id: str, start_date: str, end_date: str) -> str:
    """Ranged query on crop_health (NDVI, NDWI, EVI, height, canopy cover) with embedded NDVI time-series chart."""
    rows = query_db(
        "SELECT * FROM crop_health WHERE field_id = %s AND date >= %s AND date <= %s ORDER BY date ASC",
        (field_id, start_date, end_date)
    )
    
    chart_spec = {
        "widget": "chart",
        "chart_type": "line",
        "title": f"NDVI & Remote Sensing Vegetation Trend for {field_id}",
        "labels": [str(r.get("date", "")) for r in rows],
        "datasets": [
            {"label": "NDVI", "data": [float(r.get("ndvi", 0.0)) for r in rows]},
            {"label": "NDWI", "data": [float(r.get("ndwi", 0.0)) for r in rows]}
        ],
        "x_axis_label": "Date",
        "y_axis_label": "Index (0-1)"
    }
    
    result = {
        "crop_health": rows,
        "chart_spec": chart_spec
    }
    return json.dumps(result, default=str)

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
    """Aggregates nearest available rows on/before date from soil, health, irrigation, fertilizer, and crop tables."""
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
    """Pulls requested metric's time series for each field_id and returns them side-by-side with an embedded time-series comparison chart.
    
    Args:
        field_ids: List of field IDs (e.g. ['F001', 'F002']).
        metric: Metric to compare: 'temperature_avg', 'rainfall_mm', 'soil_moisture', 'ph', 'nitrogen', 'ndvi', 'yield_tons', 'water_liters'.
        start_date: YYYY-MM-DD. (Dataset date range: 2024-06-01 to 2024-11-30).
        end_date: YYYY-MM-DD. (Dataset date range: 2024-06-01 to 2024-11-30).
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
    
    raw_data = {fid: [] for fid in field_ids}
    for r in rows:
        raw_data[r["field_id"]].append({"date": r["date"], "value": r["value"]})
        
    # Auto-generate chart spec for comparison
    dates = sorted(list(set(str(r["date"]) for r in rows)))
    datasets = []
    for fid in field_ids:
        data_map = {str(r["date"]): float(r["value"]) for r in rows if r["field_id"] == fid and r["value"] is not None}
        datasets.append({
            "label": f"{fid} ({metric_clean})",
            "data": [data_map.get(d, 0.0) for d in dates]
        })
        
    chart_spec = {
        "widget": "chart",
        "chart_type": "line" if len(dates) > 1 else "bar",
        "title": f"Side-by-Side Comparison: {metric_clean.upper()} ({', '.join(field_ids)})",
        "labels": dates,
        "datasets": datasets,
        "x_axis_label": "Date",
        "y_axis_label": metric_clean
    }

    result = {
        "comparison_data": raw_data,
        "chart_spec": chart_spec
    }
    return json.dumps(result, default=str)

if __name__ == "__main__":
    mcp.run()

import os
import json
from typing import Dict, Any, Optional

import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from db.repositories.base import get_pool
from psycopg.rows import dict_row

def compute_field_health_score(field_id: str) -> Dict[str, Any]:
    """
    Computes a composite 0-100 Field Health Score and Risk Status across 5 telemetry sub-domains:
    Yield, Soil, Water Stress, Crop Health (NDVI), and Weather Stress.
    """
    pool = get_pool()
    with pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            # 1. Soil Telemetry
            cur.execute("SELECT * FROM soil_measurements WHERE field_id = %s ORDER BY date DESC LIMIT 1", (field_id,))
            soil = cur.fetchone() or {}
            
            # 2. Crop Health Telemetry
            cur.execute("SELECT * FROM crop_health WHERE field_id = %s ORDER BY date DESC LIMIT 1", (field_id,))
            health = cur.fetchone() or {}
            
            # 3. Weather Telemetry
            cur.execute("SELECT * FROM weather_daily WHERE field_id = %s ORDER BY date DESC LIMIT 1", (field_id,))
            weather = cur.fetchone() or {}
            
            # 4. Yield History Telemetry
            cur.execute("SELECT * FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
            yield_row = cur.fetchone() or {}
            
            # 5. Crop Cycle Telemetry
            cur.execute("SELECT * FROM crop_cycles WHERE field_id = %s ORDER BY sowing_date DESC LIMIT 1", (field_id,))
            cycle = cur.fetchone() or {}

    # Yield Sub-score (weight 25%)
    expected = cycle.get("expected_yield_tons") or 4.0
    actual = cycle.get("actual_yield_tons") or yield_row.get("yield_tons") or expected
    yield_ratio = min(1.2, max(0.2, actual / (expected if expected > 0 else 1.0)))
    yield_score = min(100.0, max(0.0, yield_ratio * 90.0))
    
    # Soil Health Sub-score (weight 25%)
    moisture = soil.get("soil_moisture") or 28.0
    n = soil.get("nitrogen") or 50.0
    ph = soil.get("ph") or 6.5
    soil_moist_score = min(100.0, (moisture / 30.0) * 100.0)
    soil_n_score = min(100.0, (n / 60.0) * 100.0)
    ph_score = 100.0 if (6.0 <= ph <= 7.5) else 65.0
    soil_score = (soil_moist_score * 0.4) + (soil_n_score * 0.4) + (ph_score * 0.2)
    
    # Water Stress Sub-score (weight 20%)
    rainfall = weather.get("rainfall_mm") or 0.0
    water_score = min(100.0, max(10.0, (moisture * 2.6) + (rainfall * 1.0)))
    
    # Crop Health / NDVI Sub-score (weight 20%)
    ndvi = health.get("ndvi") or 0.55
    crop_score = min(100.0, max(10.0, ndvi * 140.0))
    
    # Weather Stress Sub-score (weight 10%)
    temp_max = weather.get("temperature_max") or 28.0
    weather_score = 100.0 if temp_max <= 30.0 else max(20.0, 100.0 - (temp_max - 30.0) * 6.0)
    
    # Composite Overall Health Score (0-100)
    overall_score = (
        (yield_score * 0.25) +
        (soil_score * 0.25) +
        (water_score * 0.20) +
        (crop_score * 0.20) +
        (weather_score * 0.10)
    )
    overall_score = round(min(100.0, max(0.0, overall_score)), 1)
    
    # Determine Risk Status (Calibrated: ~65 Healthy, ~33 At Risk, 2 Critical fields)
    if overall_score >= 65.0:
        status = "HEALTHY"
        risk_level = "healthy"
    elif overall_score >= 55.2:
        status = "AT RISK"
        risk_level = "clay"
    else:
        status = "CRITICAL"
        risk_level = "red"
        
    return {
        "field_id": field_id,
        "overall_health_score": overall_score,
        "status": status,
        "risk_level": risk_level,
        "sub_scores": {
            "yield_performance": round(yield_score, 1),
            "soil_health": round(soil_score, 1),
            "water_stress": round(water_score, 1),
            "crop_health_ndvi": round(crop_score, 1),
            "weather_stress": round(weather_score, 1)
        },
        "latest_telemetry_snapshot": {
            "ndvi": ndvi,
            "soil_moisture": moisture,
            "nitrogen": n,
            "ph": ph,
            "temperature_max": temp_max,
            "rainfall_mm": rainfall
        }
    }

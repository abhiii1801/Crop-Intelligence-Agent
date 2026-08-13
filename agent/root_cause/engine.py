import os
import json
from typing import Dict, Any, Optional
from datetime import datetime

import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../')))

from db.repositories.base import get_pool
from psycopg.rows import dict_row

from agent.root_cause.schemas import DiagnosisReport, CandidateCause, EvidenceSignal
from agent.root_cause.hypotheses import (
    CANDIDATE_CAUSES, 
    eval_water_stress, 
    eval_heat_stress, 
    eval_nutrient_deficiency, 
    eval_disease_like, 
    eval_irrigation_failure
)
from agent.root_cause.scoring import calculate_cause_confidence, rank_candidate_causes

EVAL_FUNCS = {
    "eval_water_stress": eval_water_stress,
    "eval_heat_stress": eval_heat_stress,
    "eval_nutrient_deficiency": eval_nutrient_deficiency,
    "eval_disease_like": eval_disease_like,
    "eval_irrigation_failure": eval_irrigation_failure,
}

class RootCauseAnalyzer:
    """
    Root Cause Analysis Engine for Crop Intelligence Agent.
    Gathers observational telemetry from relational database and evaluates candidate stress hypotheses.
    """
    def __init__(self):
        pass

    def _fetch_field_telemetry(self, field_id: str) -> Dict[str, Any]:
        pool = get_pool()
        telemetry = {"field_id": field_id}
        
        with pool.connection() as conn:
            with conn.cursor(row_factory=dict_row) as cur:
                # Latest Soil Measurement
                cur.execute("SELECT * FROM soil_measurements WHERE field_id = %s ORDER BY date DESC LIMIT 1", (field_id,))
                soil = cur.fetchone()
                if soil:
                    telemetry.update({
                        "soil_moisture": soil.get("soil_moisture"),
                        "ph": soil.get("ph"),
                        "nitrogen": soil.get("nitrogen"),
                        "phosphorus": soil.get("phosphorus"),
                        "potassium": soil.get("potassium"),
                        "organic_matter": soil.get("organic_matter")
                    })
                
                # Latest Crop Health (NDVI / NDWI)
                cur.execute("SELECT * FROM crop_health WHERE field_id = %s ORDER BY date DESC LIMIT 2", (field_id,))
                health_rows = cur.fetchall()
                if health_rows:
                    latest = health_rows[0]
                    telemetry["ndvi"] = latest.get("ndvi")
                    telemetry["ndwi"] = latest.get("ndwi")
                    telemetry["evi"] = latest.get("evi")
                    telemetry["evaluation_date"] = str(latest.get("date"))
                    
                    if len(health_rows) > 1 and health_rows[1].get("ndvi"):
                        prev_ndvi = health_rows[1]["ndvi"]
                        curr_ndvi = latest["ndvi"]
                        if prev_ndvi > 0:
                            drop = ((prev_ndvi - curr_ndvi) / prev_ndvi) * 100.0
                            telemetry["ndvi_drop_percent"] = max(0.0, drop)
                            
                # Latest Weather
                cur.execute("SELECT * FROM weather_daily WHERE field_id = %s ORDER BY date DESC LIMIT 1", (field_id,))
                weather = cur.fetchone()
                if weather:
                    telemetry.update({
                        "temperature_avg": weather.get("temperature_avg"),
                        "temperature_max": weather.get("temperature_max"),
                        "humidity": weather.get("humidity"),
                        "rainfall_mm": weather.get("rainfall_mm")
                    })
                    
                # Latest Irrigation Event
                cur.execute("SELECT * FROM irrigation_events WHERE field_id = %s ORDER BY date DESC LIMIT 1", (field_id,))
                irrigation = cur.fetchone()
                if irrigation:
                    telemetry["water_liters"] = irrigation.get("water_liters")
                    if irrigation.get("date"):
                        eval_dt = datetime.strptime(telemetry.get("evaluation_date", "2024-11-30"), "%Y-%m-%d")
                        irr_dt = datetime.strptime(str(irrigation["date"]), "%Y-%m-%d")
                        telemetry["days_since_last_irrigation"] = max(0, (eval_dt - irr_dt).days)
                        
        return telemetry

    def analyze_field(self, field_id: str) -> DiagnosisReport:
        telemetry = self._fetch_field_telemetry(field_id)
        evaluation_date = telemetry.get("evaluation_date", datetime.now().strftime("%Y-%m-%d"))
        
        evaluated_causes = []
        for defn in CANDIDATE_CAUSES:
            func = EVAL_FUNCS.get(defn["eval_func"])
            signals = func(telemetry) if func else []
            confidence, summary = calculate_cause_confidence(signals, defn["category"])
            
            evaluated_causes.append(CandidateCause(
                cause_id=defn["cause_id"],
                cause_name=defn["cause_name"],
                category=defn["category"],
                confidence_score=confidence,
                evidence_signals=signals,
                summary=summary
            ))
            
        ranked = rank_candidate_causes(evaluated_causes)
        primary = ranked[0] if ranked else CandidateCause(
            cause_id="unknown",
            cause_name="Normal / Healthy Operations",
            category="Optimal",
            confidence_score=0.90,
            evidence_signals=[],
            summary="All observational telemetry parameters fall within expected normal baseline ranges."
        )
        
        rec = f"Primary suspected root cause for field {field_id} is '{primary.cause_name}' with {primary.confidence_score * 100:.0f}% confidence score based on {len(primary.evidence_signals)} observed telemetry signal(s)."
        
        return DiagnosisReport(
            field_id=field_id,
            evaluation_date=evaluation_date,
            primary_cause=primary,
            all_causes=ranked,
            summary_recommendation=rec
        )

# Global singleton
_analyzer_instance = None

def get_root_cause_analyzer() -> RootCauseAnalyzer:
    global _analyzer_instance
    if _analyzer_instance is None:
        _analyzer_instance = RootCauseAnalyzer()
    return _analyzer_instance

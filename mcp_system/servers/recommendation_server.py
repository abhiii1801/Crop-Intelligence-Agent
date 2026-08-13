import os
import json
from mcp.server.fastmcp import FastMCP
from psycopg.rows import dict_row

import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from db.repositories.base import get_pool

mcp = FastMCP("Crop Intelligence - Recommendation")

def query_db(sql: str, params: tuple = ()):
    pool = get_pool()
    with pool.connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(sql, params)
            return cur.fetchall()

@mcp.tool()
def simulate_rainfall_scenario(field_id: str, rainfall_change_percent: float) -> str:
    """Simulates yield impact if rainfall increases or decreases by a specified percentage with embedded comparison chart.
    
    Args:
        field_id: Field ID (e.g. 'F001').
        rainfall_change_percent: Percentage change in seasonal rainfall (e.g. -20.0 for 20% drought, +15.0 for 15% increase).
    """
    rows = query_db("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
    baseline_yield = float(rows[0]["yield_per_hectare"]) if rows else 4.0
    
    yield_delta_percent = (rainfall_change_percent / 10.0) * 4.5
    simulated_yield = float(baseline_yield * (1.0 + (yield_delta_percent / 100.0)))
    
    impact = "reduction" if rainfall_change_percent < 0 else "increase"
    
    chart_spec = {
        "widget": "chart",
        "chart_type": "bar",
        "title": f"Rainfall Scenario Simulation for {field_id} ({rainfall_change_percent:+.1f}% Rainfall)",
        "labels": ["Baseline Yield", "Simulated Yield"],
        "datasets": [{
            "label": "Yield (t/ha)",
            "data": [round(baseline_yield, 2), round(simulated_yield, 2)]
        }],
        "x_axis_label": "Rainfall Scenario",
        "y_axis_label": "Yield (t/ha)"
    }
    
    result = {
        "field_id": field_id,
        "scenario": f"Rainfall change of {rainfall_change_percent:+.1f}%",
        "baseline_yield_tons_per_ha": round(baseline_yield, 2),
        "simulated_yield_tons_per_ha": round(simulated_yield, 2),
        "yield_impact_percent": round(yield_delta_percent, 2),
        "chart_spec": chart_spec,
        "recommendation": f"A {abs(rainfall_change_percent):.1f}% {impact} in rainfall is projected to result in a {abs(yield_delta_percent):.1f}% {impact} in yield."
    }
    return json.dumps(result, indent=2)

@mcp.tool()
def simulate_irrigation_scenario(field_id: str, additional_water_liters: float) -> str:
    """Simulates yield response to applying additional irrigation volume in liters with embedded comparison chart.
    
    Args:
        field_id: Field ID (e.g. 'F001').
        additional_water_liters: Additional irrigation water volume in liters.
    """
    rows = query_db("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
    baseline_yield = float(rows[0]["yield_per_hectare"]) if rows else 4.0
    
    yield_gain = (additional_water_liters / 10000.0) * 0.15
    yield_gain = min(yield_gain, 0.8)
    simulated_yield = baseline_yield + yield_gain
    
    chart_spec = {
        "widget": "chart",
        "chart_type": "bar",
        "title": f"Irrigation Scenario Yield Response for {field_id} (+{additional_water_liters:,.0f} L)",
        "labels": ["Baseline Yield", "With Supplemental Irrigation"],
        "datasets": [{
            "label": "Yield (t/ha)",
            "data": [round(baseline_yield, 2), round(simulated_yield, 2)]
        }],
        "x_axis_label": "Irrigation Scenario",
        "y_axis_label": "Yield (t/ha)"
    }
    
    result = {
        "field_id": field_id,
        "additional_water_liters": additional_water_liters,
        "baseline_yield_tons_per_ha": round(baseline_yield, 2),
        "simulated_yield_tons_per_ha": round(simulated_yield, 2),
        "yield_gain_tons_per_ha": round(yield_gain, 2),
        "chart_spec": chart_spec,
        "recommendation": f"Applying {additional_water_liters:,.0f} L of supplemental irrigation is projected to improve yield by +{yield_gain:.2f} t/ha."
    }
    return json.dumps(result, indent=2)

@mcp.tool()
def simulate_fertilizer_scenario(field_id: str, nitrogen_delta_kg: float = 0.0, phosphorus_delta_kg: float = 0.0, potassium_delta_kg: float = 0.0) -> str:
    """Simulates yield response to applying additional or reduced NPK fertilizer amounts in kg per hectare with embedded comparison chart.
    
    Args:
        field_id: Field ID (e.g. 'F001').
        nitrogen_delta_kg: Change in Nitrogen application in kg/ha (e.g. +20.0 for extra 20kg N).
        phosphorus_delta_kg: Change in Phosphorus application in kg/ha.
        potassium_delta_kg: Change in Potassium application in kg/ha.
    """
    rows = query_db("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
    baseline_yield = float(rows[0]["yield_per_hectare"]) if rows else 4.0
    
    n_gain = (nitrogen_delta_kg / 10.0) * 0.12
    p_gain = (phosphorus_delta_kg / 10.0) * 0.06
    k_gain = (potassium_delta_kg / 10.0) * 0.04
    
    total_yield_gain = max(-1.2, min(1.0, n_gain + p_gain + k_gain))
    simulated_yield = round(baseline_yield + total_yield_gain, 2)
    
    chart_spec = {
        "widget": "chart",
        "chart_type": "bar",
        "title": f"NPK Fertilizer Response for {field_id}",
        "labels": ["Baseline Yield", "With Adjusted NPK"],
        "datasets": [{
            "label": "Yield (t/ha)",
            "data": [round(baseline_yield, 2), round(simulated_yield, 2)]
        }],
        "x_axis_label": "Fertilizer Application",
        "y_axis_label": "Yield (t/ha)"
    }
    
    result = {
        "field_id": field_id,
        "fertilizer_delta_kg": {
            "nitrogen_kg": nitrogen_delta_kg,
            "phosphorus_kg": phosphorus_delta_kg,
            "potassium_kg": potassium_delta_kg
        },
        "baseline_yield_tons_per_ha": round(baseline_yield, 2),
        "simulated_yield_tons_per_ha": simulated_yield,
        "yield_delta_tons_per_ha": round(total_yield_gain, 2),
        "chart_spec": chart_spec,
        "recommendation": f"Adjusting fertilizer NPK inputs by [{nitrogen_delta_kg:+.0f}kg N, {phosphorus_delta_kg:+.0f}kg P, {potassium_delta_kg:+.0f}kg K] is projected to result in a {total_yield_gain:+.2f} t/ha yield response."
    }
    return json.dumps(result, indent=2)

if __name__ == "__main__":
    mcp.run()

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
    """Simulates yield impact if rainfall increases or decreases by a specified percentage.
    
    Args:
        field_id: Field ID (e.g. 'F001').
        rainfall_change_percent: Percentage change in seasonal rainfall (e.g. -20.0 for 20% drought, +15.0 for 15% increase).
    """
    rows = query_db("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
    baseline_yield = rows[0]["yield_per_hectare"] if rows else 4.0
    
    # Sensitivity factor: 10% change in rainfall leads to ~4.5% yield variation
    yield_delta_percent = (rainfall_change_percent / 10.0) * 4.5
    simulated_yield = baseline_yield * (1.0 + (yield_delta_percent / 100.0))
    
    impact = "reduction" if rainfall_change_percent < 0 else "increase"
    
    result = {
        "field_id": field_id,
        "scenario": f"Rainfall change of {rainfall_change_percent:+.1f}%",
        "baseline_yield_tons_per_ha": round(baseline_yield, 2),
        "simulated_yield_tons_per_ha": round(simulated_yield, 2),
        "yield_impact_percent": round(yield_delta_percent, 2),
        "recommendation": f"A {abs(rainfall_change_percent):.1f}% {impact} in rainfall is projected to result in a {abs(yield_delta_percent):.1f}% {impact} in yield."
    }
    return json.dumps(result, indent=2)

@mcp.tool()
def simulate_irrigation_scenario(field_id: str, additional_water_liters: float) -> str:
    """Simulates yield response to applying additional irrigation volume in liters.
    
    Args:
        field_id: Field ID (e.g. 'F001').
        additional_water_liters: Additional irrigation water volume in liters.
    """
    rows = query_db("SELECT yield_per_hectare FROM yield_history WHERE field_id = %s ORDER BY season DESC LIMIT 1", (field_id,))
    baseline_yield = rows[0]["yield_per_hectare"] if rows else 4.0
    
    # Diminishing returns model for additional irrigation
    yield_gain = (additional_water_liters / 10000.0) * 0.15
    yield_gain = min(yield_gain, 0.8) # Cap max gain
    simulated_yield = baseline_yield + yield_gain
    
    result = {
        "field_id": field_id,
        "additional_water_liters": additional_water_liters,
        "baseline_yield_tons_per_ha": round(baseline_yield, 2),
        "simulated_yield_tons_per_ha": round(simulated_yield, 2),
        "yield_gain_tons_per_ha": round(yield_gain, 2),
        "recommendation": f"Applying {additional_water_liters:,.0f} L of supplemental irrigation is projected to improve yield by +{yield_gain:.2f} t/ha."
    }
    return json.dumps(result, indent=2)

if __name__ == "__main__":
    mcp.run()

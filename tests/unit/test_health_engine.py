import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from db.repositories.health_engine import compute_field_health_score
from mcp_system.client.manager import get_mcp_manager

def test_field_health_engine():
    health = compute_field_health_score("F001")
    assert health["field_id"] == "F001"
    assert 0.0 <= health["overall_health_score"] <= 100.0
    assert health["status"] in ["HEALTHY", "AT RISK", "CRITICAL"]
    assert "yield_performance" in health["sub_scores"]
    assert "soil_health" in health["sub_scores"]
    assert "water_stress" in health["sub_scores"]

def test_fertilizer_simulation_tool():
    manager = get_mcp_manager()
    tool = manager.tool_map.get("simulate_fertilizer_scenario")
    assert tool is not None
    
    res = tool.invoke({"field_id": "F001", "nitrogen_delta_kg": 20.0, "phosphorus_delta_kg": 10.0})
    assert "F001" in res
    assert "fertilizer_delta_kg" in res
    assert "simulated_yield_tons_per_ha" in res

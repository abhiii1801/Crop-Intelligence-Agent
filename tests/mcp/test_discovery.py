import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from mcp_system.client.manager import get_mcp_manager

def test_mcp_client_manager_discovery():
    manager = get_mcp_manager()
    manifest = manager.get_server_manifest()
    
    # Assert all 4 MCP servers are discovered
    assert "agriculture" in manifest
    assert "analytics" in manifest
    assert "research" in manifest
    assert "recommendation" in manifest
    
    # Assert key tools exist in manifest
    assert "get_field" in manifest["agriculture"]
    assert "compare_fields" in manifest["agriculture"]
    assert "predict_yield" in manifest["analytics"]
    assert "detect_anomaly" in manifest["analytics"]
    assert "search_research" in manifest["research"]
    assert "simulate_rainfall_scenario" in manifest["recommendation"]
    assert "simulate_irrigation_scenario" in manifest["recommendation"]

def test_recommendation_simulation_tools():
    manager = get_mcp_manager()
    tool_map = manager.tool_map
    
    assert "simulate_rainfall_scenario" in tool_map
    assert "simulate_irrigation_scenario" in tool_map
    
    rainfall_sim = tool_map["simulate_rainfall_scenario"]
    res = rainfall_sim.invoke({"field_id": "F001", "rainfall_change_percent": -20.0})
    assert "F001" in res
    assert "baseline_yield_tons_per_ha" in res
    assert "simulated_yield_tons_per_ha" in res
    
    irrigation_sim = tool_map["simulate_irrigation_scenario"]
    res2 = irrigation_sim.invoke({"field_id": "F001", "additional_water_liters": 15000.0})
    assert "F001" in res2
    assert "additional_water_liters" in res2

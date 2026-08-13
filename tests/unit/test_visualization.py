import sys
import os
import json

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from mcp_system.client.manager import get_mcp_manager

def test_visualization_mcp_server():
    manager = get_mcp_manager()
    manifest = manager.get_server_manifest()
    
    assert "visualization" in manifest
    assert "generate_chart" in manifest["visualization"]
    
    chart_tool = manager.tool_map.get("generate_chart")
    assert chart_tool is not None
    
    res = chart_tool.invoke({
        "chart_type": "line",
        "title": "Soil Moisture Comparison: F001 vs F002",
        "labels": ["2024-11-23", "2024-11-24", "2024-11-25"],
        "datasets": [
            {"label": "F001 Moisture (%)", "data": [22.4, 21.8, 21.2]},
            {"label": "F002 Moisture (%)", "data": [34.1, 33.8, 33.2]}
        ],
        "x_axis_label": "Date",
        "y_axis_label": "Moisture (%)"
    })
    
    assert "widget" in res
    assert "chart" in res
    assert "Soil Moisture Comparison" in res
    assert "F001 Moisture (%)" in res

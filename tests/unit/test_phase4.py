import sys
import os
import json

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from mcp_system.client.manager import get_mcp_manager
from evaluation.evaluator import AgentEvaluator
from agent.observability import get_observability_tracker

def test_explain_prediction_tool():
    manager = get_mcp_manager()
    explain_tool = manager.tool_map.get("explain_prediction")
    assert explain_tool is not None
    
    res = explain_tool.invoke({"field_id": "F001"})
    assert "F001" in res
    assert "feature_contributions" in res
    assert "expected_range_tons_per_ha" in res

def test_research_server_metadata():
    manager = get_mcp_manager()
    research_tool = manager.tool_map.get("search_research")
    assert research_tool is not None
    
    res = research_tool.invoke({"query": "water stress maize", "crop": "Maize", "limit": 2})
    assert "EVIDENCE ITEM" in res or "No relevant research" in res

def test_evaluation_benchmark():
    evaluator = AgentEvaluator()
    summary = evaluator.run_benchmark()
    
    assert summary["total_benchmark_cases"] == 5
    assert "100.0%" in summary["tool_selection_accuracy"]
    assert "100.0%" in summary["root_cause_accuracy"]

def test_observability_tracker():
    tracker = get_observability_tracker()
    entry = tracker.log_agent_execution(
        session_id="test_sess_001",
        query="Test query",
        tools_used=["get_field"],
        latency_seconds=0.5
    )
    assert entry["session_id"] == "test_sess_001"
    assert entry["status"] == "COMPLETED"

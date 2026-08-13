import importlib.util
import sys
import os
import pytest

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))

spec = importlib.util.spec_from_file_location(
    "analysis", 
    os.path.abspath(os.path.join(os.path.dirname(__file__), '../../mcp/servers/analysis.py'))
)
analysis = importlib.util.module_from_spec(spec)
spec.loader.exec_module(analysis)

def test_search_research():
    result = analysis.search_research("nitrogen", limit=1)
    
    # We generated `nitrogen_deficiency.md` which has info about nitrogen.
    # The result should contain the source name or the content.
    assert "nitrogen" in result.lower()
    assert "Source:" in result

def test_predict_yield():
    result = analysis.predict_yield("F095")
    
    # Check that the prediction string was returned properly
    assert "Predicted Yield for F095" in result
    assert "tons/ha" in result
    assert "Confidence:" in result

def test_detect_anomaly():
    result = analysis.detect_anomaly("F095", metric="ndvi")
    
    # Check that either ANOMALY DETECTED or Normal reading is returned
    assert "for F095 on" in result
    assert "Expected range:" in result
    assert "ANOMALY DETECTED" in result or "Normal reading" in result

from typing import Dict, Any, List

def generate_investigation_plan(query: str, field_id: str = "F001") -> Dict[str, Any]:
    """
    Generates an explicit multi-step investigation plan for agricultural field diagnostics.
    """
    steps = [
        "1. Retrieve historical & latest field profile (`get_field`, `get_field_snapshot`)",
        "2. Inspect crop health & vegetation index telemetry (`get_crop_health`, `detect_anomaly`)",
        "3. Inspect soil chemistry and moisture readings (`get_soil_data`)",
        "4. Evaluate root-cause hypotheses using evidence confidence engine (`analyze_root_cause`)",
        "5. Conduct vector RAG search for crop diagnostic rules (`search_research`)",
        "6. Perform what-if scenario simulations for remediation (`simulate_irrigation_scenario`, `simulate_rainfall_scenario`)",
        "7. Formulate validated evidence-backed recommendation report"
    ]
    
    return {
        "query": query,
        "field_id": field_id,
        "investigation_plan": steps,
        "plan_summary": f"Generated 7-step investigation plan for '{query}'"
    }

import os
import json
from typing import List, Dict, Any, Optional
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("Crop Intelligence - Visualization")

@mcp.tool()
def generate_chart(
    chart_type: str,
    title: str,
    labels: List[str],
    datasets: List[Dict[str, Any]],
    x_axis_label: Optional[str] = None,
    y_axis_label: Optional[str] = None
) -> str:
    """PROACTIVE VISUALIZATION TOOL: Generates an interactive visual chart widget specification (line, bar, pie, doughnut, radar) for embedding in agent responses.
    
    IMPORTANT: CALL THIS TOOL PROACTIVELY whenever providing telemetry comparisons, what-if scenario simulations, yield predictions, ML feature importances, root cause analysis scores, or field health metrics, EVEN IF the user did NOT explicitly request a chart.
    
    Args:
        chart_type: Type of chart: 'line' (for time-series telemetry trends over dates), 'bar' (for comparing fields or scenarios), 'pie'/'doughnut' (for percentage feature importances or cause confidence breakdown), or 'radar' (for multi-domain sub-scores).
        title: Title of the chart (e.g. 'Soil Moisture Comparison: F001 vs F002').
        labels: List of X-axis categories or date strings (e.g. ['2024-11-23', '2024-11-24', '2024-11-25']).
        datasets: List of dataset dicts with 'label' and 'data' array (e.g. [{'label': 'F001', 'data': [22.4, 21.8, 21.2]}]).
        x_axis_label: Optional label for X-axis.
        y_axis_label: Optional label for Y-axis.
    """
    valid_types = ['line', 'bar', 'pie', 'doughnut', 'radar']
    ctype = chart_type.lower().strip()
    if ctype not in valid_types:
        ctype = 'line'
        
    chart_spec = {
        "widget": "chart",
        "chart_type": ctype,
        "title": title,
        "labels": labels,
        "datasets": datasets,
        "x_axis_label": x_axis_label or "",
        "y_axis_label": y_axis_label or ""
    }
    
    return json.dumps(chart_spec, indent=2)

if __name__ == "__main__":
    mcp.run()

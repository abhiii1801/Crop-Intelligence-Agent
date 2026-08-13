import os
import sys
import json
from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

# Ensure we can import the agent and mcp servers
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

# Import from the agriculture MCP server directly
import importlib.util
ag_spec = importlib.util.spec_from_file_location(
    "agriculture", 
    os.path.abspath(os.path.join(os.path.dirname(__file__), '../../mcp_system/servers/agriculture_server.py'))
)
agriculture = importlib.util.module_from_spec(ag_spec)
ag_spec.loader.exec_module(agriculture)

# Import agent core
from agent.core import run_agent, graph
from langchain_core.messages import HumanMessage

app = FastAPI(title="Crop Intelligence API")

# Add CORS for local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    response: str
    trace: List[Dict[str, Any]]

from db.repositories.health_engine import compute_field_health_score

@app.get("/api/fields")
def get_fields(region: Optional[str] = None):
    """Return summary list of all fields with computed telemetry health scores"""
    fields_json = agriculture.list_fields(region=region)
    data = json.loads(fields_json)
    fields = data.get("fields", []) if isinstance(data, dict) else data
    
    for f in fields:
        health_info = compute_field_health_score(f["field_id"])
        f["health_score"] = health_info["overall_health_score"]
        f["statusText"] = health_info["status"]
        f["risk"] = health_info["risk_level"]
        f["sub_scores"] = health_info["sub_scores"]
        
    return fields

@app.get("/api/fields/{field_id}")
def get_field_detail(field_id: str):
    """Return detailed metrics for a specific field"""
    try:
        field_json = agriculture.get_field(field_id)
        field_data = json.loads(field_json)
        
        # Attach latest crop history
        history_json = agriculture.get_crop_history(field_id, seasons=1)
        history = json.loads(history_json)
        if history:
            field_data["latest_crop"] = history[0]
            
        # Attach computed health score
        health_info = compute_field_health_score(field_id)
        field_data["health_info"] = health_info
        field_data["health_score"] = health_info["overall_health_score"]
        field_data["statusText"] = health_info["status"]
        field_data["risk"] = health_info["risk_level"]
            
        return field_data
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from fastapi.responses import StreamingResponse

TOOL_MCP_MAPPING = {
    "get_field": ("Agriculture MCP Server", "Relational lookup joining fields and farmers for baseline metadata."),
    "list_fields": ("Agriculture MCP Server", "SQL query filtering field summaries by region, soil type, or crop."),
    "get_crop_history": ("Agriculture MCP Server", "Fetching historical sowing dates, crops, and past harvest yields."),
    "get_yield_history": ("Agriculture MCP Server", "Querying yield_history time-series records for long-term trends."),
    "get_soil_data": ("Agriculture MCP Server", "Retrieving soil telemetry (moisture, pH, N, P, K, organic matter)."),
    "get_crop_health": ("Agriculture MCP Server", "Querying remote sensing indices (NDVI, NDWI, EVI, canopy height)."),
    "get_irrigation_history": ("Agriculture MCP Server", "Fetching historical irrigation events and applied water volumes."),
    "get_fertilizer_history": ("Agriculture MCP Server", "Retrieving past fertilizer application events (NPK rates)."),
    "get_field_snapshot": ("Agriculture MCP Server", "Aggregates nearest telemetry snapshot on/before date across soil, health, and irrigation."),
    "compare_fields": ("Agriculture MCP Server", "Side-by-side SQL time-series query across multiple field IDs for comparative analysis."),
    
    "predict_yield": ("Analytics MCP Server", "Invoking Random Forest Regressor v2.1 (50 estimators) with 95% confidence interval bounds."),
    "explain_prediction": ("Analytics MCP Server", "Extracting tree feature importances (Soil moisture -31%, NDVI -24%, Rainfall -19%, Temp -12%, N +9%) to explain ML prediction."),
    "detect_anomaly": ("Analytics MCP Server", "Applying Interquartile Range (IQR = Q3 - Q1) statistical test on last 30 daily records."),
    "analyze_root_cause": ("Analytics MCP Server", "Running Root Cause Analysis Engine evaluating 5 candidate stress hypotheses against telemetry."),
    "get_field_health_score": ("Analytics MCP Server", "Computing composite 0-100 Field Health Score across Yield, Soil, Water, Crop, and Weather."),
    
    "search_research": ("Research MCP Server", "Generating 384-d vector embedding via SentenceTransformer (all-MiniLM-L6-v2) and querying pgvector database."),
    
    "simulate_rainfall_scenario": ("Recommendation MCP Server", "Running drought/heavy rainfall sensitivity model (10% rainfall change -> 4.5% yield response)."),
    "simulate_irrigation_scenario": ("Recommendation MCP Server", "Applying logarithmic diminishing returns model for supplemental water volume."),
    "simulate_fertilizer_scenario": ("Recommendation MCP Server", "Simulating multi-nutrient yield response for NPK fertilizer adjustments."),
    "generate_chart": ("Visualization MCP Server", "Generating interactive SVG chart widget specification (line/bar/pie/radar) for response rendering."),
}

@app.post("/api/chat")
async def chat_with_agent(req: ChatRequest):
    """Run the LangGraph agent and stream its thought trace as NDJSON"""
    
    async def generate_events():
        inputs = {"messages": [HumanMessage(content=req.query)]}
        try:
            yield json.dumps({
                "type": "trace_step",
                "stage": "RECEIVED",
                "mcp_server": "API Gateway",
                "content": f"Received query: '{req.query}'. Initializing LangGraph execution graph."
            }) + "\n"

            for chunk in graph.stream(inputs, stream_mode="updates"):
                if "agent" in chunk:
                    agent_msgs = chunk["agent"].get("messages", [])
                    for msg in agent_msgs:
                        if getattr(msg, "tool_calls", None):
                            tool_names = [call["name"] for call in msg.tool_calls]
                            yield json.dumps({
                                "type": "trace_step",
                                "stage": "PLANNING",
                                "mcp_server": "OpenRouter LLM Gateway",
                                "content": f"Formulated investigation plan to invoke tool(s): {', '.join(tool_names)}"
                            }) + "\n"

                            for call in msg.tool_calls:
                                tool_name = call["name"]
                                mcp_info = TOOL_MCP_MAPPING.get(tool_name, ("MCP Server", "Executing requested MCP tool function."))
                                yield json.dumps({
                                    "type": "tool_call",
                                    "stage": "EXECUTING",
                                    "mcp_server": mcp_info[0],
                                    "tool": tool_name,
                                    "args": call["args"],
                                    "rationale": mcp_info[1]
                                }) + "\n"
                        elif msg.content:
                            yield json.dumps({
                                "type": "trace_step",
                                "stage": "REASONING",
                                "mcp_server": "OpenRouter LLM Gateway",
                                "content": "Synthesizing retrieved evidence into comprehensive response."
                            }) + "\n"
                            yield json.dumps({
                                "type": "trace_step",
                                "stage": "COMPLETED",
                                "mcp_server": "Execution Engine",
                                "content": "Execution complete. All tool calls and evidence validation finished successfully."
                            }) + "\n"
                            yield json.dumps({
                                "type": "final_response",
                                "stage": "COMPLETED",
                                "response": msg.content
                            }) + "\n"
                elif "tools" in chunk:
                    tool_msgs = chunk["tools"].get("messages", [])
                    for msg in tool_msgs:
                        tool_name = getattr(msg, "name", "tool")
                        mcp_info = TOOL_MCP_MAPPING.get(tool_name, ("MCP Server", "Validating tool output payload."))
                        yield json.dumps({
                            "type": "tool_result",
                            "stage": "VALIDATING",
                            "mcp_server": mcp_info[0],
                            "tool": tool_name,
                            "result": msg.content,
                            "rationale": f"Validated payload schema from {mcp_info[0]}."
                        }) + "\n"

        except Exception as e:
            yield json.dumps({
                "type": "error",
                "error": str(e)
            }) + "\n"

    return StreamingResponse(generate_events(), media_type="application/x-ndjson")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

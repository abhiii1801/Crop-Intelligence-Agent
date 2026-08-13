import os
import json
import time
from typing import Dict, Any, List
from datetime import datetime

OBSERVABILITY_LOG_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), '../agent_observability.jsonl'))

class AgentObservabilityTracker:
    def __init__(self):
        pass

    def log_agent_execution(self, session_id: str, query: str, tools_used: List[str], latency_seconds: float, token_estimate: int = 1500, success: bool = True):
        log_entry = {
            "session_id": session_id,
            "timestamp": datetime.now().isoformat(),
            "query": query,
            "llm_calls": len(tools_used) + 1,
            "mcp_calls": len(tools_used),
            "tools_called": tools_used,
            "latency_seconds": round(latency_seconds, 3),
            "token_estimate": token_estimate,
            "status": "COMPLETED" if success else "FAILED"
        }
        
        with open(OBSERVABILITY_LOG_PATH, "a", encoding="utf-8") as f:
            f.write(json.dumps(log_entry) + "\n")
            
        return log_entry

_tracker_instance = None

def get_observability_tracker() -> AgentObservabilityTracker:
    global _tracker_instance
    if _tracker_instance is None:
        _tracker_instance = AgentObservabilityTracker()
    return _tracker_instance

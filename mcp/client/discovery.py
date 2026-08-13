import inspect
from typing import List, Dict, Any, Callable
from langchain_core.tools import tool, BaseTool

def discover_tools_from_server(server_instance) -> List[BaseTool]:
    """
    Discovers tools from an MCP server instance (FastMCP server) 
    and returns them wrapped as LangChain BaseTool objects for LLM binding.
    """
    discovered_tools = []
    
    # FastMCP stores tools in server_instance._tool_manager._tools or list_tools()
    if hasattr(server_instance, "_tool_manager") and hasattr(server_instance._tool_manager, "_tools"):
        for tool_name, mcp_tool in server_instance._tool_manager._tools.items():
            func = getattr(mcp_tool, "fn", None) or getattr(mcp_tool, "func", None)
            if func:
                # Wrap func as LangChain tool
                lc_tool = tool(func)
                discovered_tools.append(lc_tool)
    elif hasattr(server_instance, "list_tools"):
        tools_list = server_instance.list_tools()
        for t in tools_list:
            if callable(t):
                discovered_tools.append(tool(t))
                
    return discovered_tools

def build_openai_tool_schema(mcp_tool_def: Dict[str, Any]) -> Dict[str, Any]:
    """Converts a standard MCP tool definition into OpenAI / OpenRouter tool schema."""
    return {
        "type": "function",
        "function": {
            "name": mcp_tool_def.get("name"),
            "description": mcp_tool_def.get("description", ""),
            "parameters": mcp_tool_def.get("parameters", {
                "type": "object",
                "properties": {},
                "required": []
            })
        }
    }

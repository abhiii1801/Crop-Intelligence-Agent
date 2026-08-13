import importlib.util
import os
from typing import List, Dict, Any
from langchain_core.tools import BaseTool
from mcp_system.client.discovery import discover_tools_from_server

class MCPClientManager:
    """
    Client Manager that connects to all Crop Intelligence MCP Servers 
    (Agriculture, Analytics, Research, Recommendation) and dynamically discovers tools.
    """
    def __init__(self):
        self.servers = {}
        self.tools: List[BaseTool] = []
        self.tool_map: Dict[str, BaseTool] = {}
        self._load_servers()

    def _load_servers(self):
        server_configs = [
            ("agriculture", "mcp_system/servers/agriculture_server.py"),
            ("analytics", "mcp_system/servers/analytics_server.py"),
            ("research", "mcp_system/servers/research_server.py"),
            ("recommendation", "mcp_system/servers/recommendation_server.py"),
            ("visualization", "mcp_system/servers/visualization_server.py"),
        ]

        base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../'))

        for name, rel_path in server_configs:
            full_path = os.path.join(base_dir, rel_path)
            if os.path.exists(full_path):
                spec = importlib.util.spec_from_file_location(f"mcp_server_{name}", full_path)
                mod = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(mod)
                
                server_mcp = getattr(mod, "mcp", None)
                if server_mcp:
                    self.servers[name] = server_mcp
                    server_tools = discover_tools_from_server(server_mcp)
                    for t in server_tools:
                        self.tools.append(t)
                        self.tool_map[t.name] = t

    def get_all_tools(self) -> List[BaseTool]:
        """Returns all dynamically discovered MCP tools across all registered MCP servers."""
        return self.tools

    def get_server_manifest(self) -> Dict[str, List[str]]:
        """Returns a manifest mapping server name to list of discovered tool names."""
        manifest = {}
        for server_name, server_mcp in self.servers.items():
            tools = discover_tools_from_server(server_mcp)
            manifest[server_name] = [t.name for t in tools]
        return manifest

_manager_instance = None

def get_mcp_manager() -> MCPClientManager:
    global _manager_instance
    if _manager_instance is None:
        _manager_instance = MCPClientManager()
    return _manager_instance

import asyncio
from mcp.server.fastmcp import FastMCP

# Initialize a basic MCP server
mcp = FastMCP("HelloWorld")

@mcp.tool()
def hello(name: str) -> str:
    """Say hello to a given name."""
    return f"Hello, {name}!"

if __name__ == "__main__":
    mcp.run()

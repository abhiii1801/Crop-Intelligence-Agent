import os
import sys
from typing import Annotated, Literal
from typing_extensions import TypedDict
from langchain_openai import ChatOpenAI
from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../')))

from mcp_system.client.manager import get_mcp_manager

# Dynamic MCP Tool Discovery
mcp_manager = get_mcp_manager()
tools = mcp_manager.get_all_tools()

SYSTEM_PROMPT = SystemMessage(content="""
You are the Crop Intelligence Agent.
AGRONOMIC REASONING DIRECTIVES:
1. Evaluate user intent and invoke the relevant MCP tool (Agriculture, Analytics, Research, Recommendation, or Visualization MCP Servers) to retrieve evidence.
2. DO NOT output markdown image syntax (like ![Chart](data:image...) or ![Chart](chart)) or phrases like "The following chart shows:". Charts are automatically rendered by the UI widget system below your report.
3. Synthesize a clear, detailed, professional agronomic Markdown report explaining your findings and evidence.
""")

# Configure LLM (OpenRouter's gpt-4o-mini with dynamic tools)
llm = ChatOpenAI(
    model="openai/gpt-4o-mini", 
    temperature=0,
    max_tokens=1500,
    openai_api_key=os.getenv("OPENROUTER_API_KEY", "mock"),
    openai_api_base="https://openrouter.ai/api/v1"
)
llm_with_tools = llm.bind_tools(tools)

class MessagesState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]

def agent_node(state: MessagesState):
    """The node that calls the LLM with system directives and dynamically bound MCP tools."""
    messages = [SYSTEM_PROMPT] + state["messages"]
    response = llm_with_tools.invoke(messages)
    return {"messages": [response]}

def should_continue(state: MessagesState) -> Literal["tools", END]:
    """Router to decide whether to call a tool or end the interaction."""
    messages = state["messages"]
    last_message = messages[-1]
    
    if getattr(last_message, "tool_calls", None):
        return "tools"
    return END

# Build LangGraph Engine
builder = StateGraph(MessagesState)

# Add Nodes
builder.add_node("agent", agent_node)
builder.add_node("tools", ToolNode(tools, handle_tool_errors=True))

# Add Edges
builder.add_edge(START, "agent")
builder.add_conditional_edges("agent", should_continue)
builder.add_edge("tools", "agent")

# Compile Execution Graph
graph = builder.compile()

def run_agent(query: str) -> str:
    """Executes the compiled LangGraph agent given a user query."""
    inputs = {"messages": [HumanMessage(content=query)]}
    
    final_response = None
    for event in graph.stream(inputs, stream_mode="values"):
        message = event["messages"][-1]
        final_response = message
        
    return final_response.content if final_response else "No response generated."

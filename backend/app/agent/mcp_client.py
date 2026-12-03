import json
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Dict, List

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

BACKEND_ROOT = Path(__file__).resolve().parent.parent.parent
MCP_SERVER_SCRIPT = BACKEND_ROOT / "mcp_server" / "server.py"


@asynccontextmanager
async def open_mcp_session():
    """Spawn the local ResolveMate MCP server over stdio and yield an initialized ClientSession."""
    server_params = StdioServerParameters(
        command=sys.executable,
        args=[str(MCP_SERVER_SCRIPT)],
        cwd=str(BACKEND_ROOT),
    )
    async with stdio_client(server_params) as (read_stream, write_stream):
        async with ClientSession(read_stream, write_stream) as session:
            await session.initialize()
            yield session


async def list_mcp_tools() -> List[Dict[str, Any]]:
    """Query the live MCP server for all registered tools via the MCP protocol."""
    async with open_mcp_session() as session:
        result = await session.list_tools()
        tools = []
        for tool in result.tools:
            tools.append(
                {
                    "name": tool.name,
                    "description": tool.description or "",
                    "input_schema": tool.inputSchema if hasattr(tool, "inputSchema") else {},
                }
            )
        return tools


def parse_tool_result(call_result: Any) -> Dict[str, Any]:
    """Extract JSON payload from an MCP CallToolResult."""
    if getattr(call_result, "structuredContent", None) and isinstance(
        call_result.structuredContent, dict
    ):
        # FastMCP / MCPServer often wraps return dicts directly or under 'result'
        sc = call_result.structuredContent
        if "result" in sc and isinstance(sc["result"], dict) and len(sc) == 1:
            return sc["result"]
        return sc

    for item in getattr(call_result, "content", []) or []:
        text = getattr(item, "text", None)
        if text:
            try:
                parsed = json.loads(text)
                if isinstance(parsed, dict):
                    return parsed
                return {"result": parsed}
            except json.JSONDecodeError:
                return {"text": text}
    return {}

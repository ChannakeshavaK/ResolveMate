from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.agent.mcp_client import list_mcp_tools
from app.config import settings
from app.database import get_db
from app.models import Dispute, McpActivityLog, Transaction
from mcp_server.tools import TOOL_CATALOG

router = APIRouter(prefix="/api", tags=["MCP & Settings"])


@router.get("/mcp/tools")
async def get_mcp_tools():
    """Fetch live registered tools from the MCP server over stdio protocol."""
    try:
        live_tools = await list_mcp_tools()
        catalog_by_name = {t["name"]: t for t in TOOL_CATALOG}
        enriched = []
        for t in live_tools:
            meta = catalog_by_name.get(t["name"], {})
            enriched.append(
                {
                    "name": t["name"],
                    "title": meta.get("title", t["name"]),
                    "description": t["description"] or meta.get("description", ""),
                    "input_schema": t.get("input_schema", {}),
                    "protocol": "Model Context Protocol (stdio)",
                }
            )
        return {
            "server_name": "ResolveMate Payment Dispute MCP Server",
            "transport": "stdio",
            "connected": True,
            "tool_count": len(enriched),
            "tools": enriched,
        }
    except Exception as exc:
        return {
            "server_name": "ResolveMate Payment Dispute MCP Server",
            "transport": "stdio",
            "connected": False,
            "error": str(exc),
            "tool_count": len(TOOL_CATALOG),
            "tools": TOOL_CATALOG,
        }


@router.get("/mcp/activity")
def get_mcp_activity(limit: int = 25, db: Session = Depends(get_db)):
    logs = (
        db.query(McpActivityLog)
        .order_by(McpActivityLog.created_at.desc(), McpActivityLog.id.desc())
        .limit(min(limit, 100))
        .all()
    )
    return {
        "count": len(logs),
        "activities": [
            {
                "id": log.id,
                "dispute_id": log.dispute_id,
                "tool_name": log.tool_name,
                "summary": log.summary,
                "status": log.status,
                "duration_ms": log.duration_ms,
                "created_at": log.created_at,
            }
            for log in logs
        ],
    }


@router.get("/settings/status")
def get_settings_status(db: Session = Depends(get_db)):
    return {
        "ai_mode": f"OpenAI-Compatible LLM ({settings.MODEL_NAME})"
        if settings.ai_enabled
        else "Rule-Based Fallback AI Engine (No API Key Required)",
        "api_key_configured": settings.ai_enabled,
        "model_name": settings.MODEL_NAME if settings.ai_enabled else "builtin-rule-engine-v1",
        "mcp_transport": "Official Python MCP SDK (stdio)",
        "database_engine": "SQLite (Local Demo Storage)",
        "simulated_mode": True,
        "counts": {
            "transactions": db.query(Transaction).count(),
            "disputes": db.query(Dispute).count(),
            "mcp_calls": db.query(McpActivityLog).count(),
        },
    }

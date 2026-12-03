import sys
from pathlib import Path
from typing import Any, Dict

# Ensure backend root is importable when launched as a subprocess via stdio
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from mcp.server.mcpserver import MCPServer

from mcp_server import tools as impl

mcp = MCPServer(
    name="ResolveMate Payment Dispute MCP Server",
    instructions=(
        "Provides simulated Indian digital payment transaction lookup, status verification, "
        "dispute classification, duplicate detection, evidence compilation, resolution recommendation, "
        "and formal complaint drafting tools for ResolveMate."
    ),
)


@mcp.tool(
    name="get_transaction_details",
    description="Search the simulated transaction database and return amount, date, merchant, payment method, and status.",
)
def get_transaction_details(transaction_id: str) -> Dict[str, Any]:
    return impl.get_transaction_details(transaction_id)


@mcp.tool(
    name="verify_transaction_status",
    description="Verify whether the simulated transaction status is Successful, Failed, Pending, or Refunded.",
)
def verify_transaction_status(transaction_id: str) -> Dict[str, Any]:
    return impl.verify_transaction_status(transaction_id)


@mcp.tool(
    name="classify_dispute",
    description="Identify the payment dispute category from the user description and transaction details.",
)
def classify_dispute(
    dispute_description: str,
    transaction_details: Dict[str, Any],
) -> Dict[str, Any]:
    return impl.classify_dispute(dispute_description, transaction_details)


@mcp.tool(
    name="check_duplicate_transaction",
    description="Check simulated transactions for matching merchant, amount, and date to detect duplicate payments.",
)
def check_duplicate_transaction(transaction_id: str) -> Dict[str, Any]:
    return impl.check_duplicate_transaction(transaction_id)


@mcp.tool(
    name="generate_evidence_summary",
    description="Generate a structured evidence summary with observed facts and missing evidence items.",
)
def generate_evidence_summary(
    transaction_details: Dict[str, Any],
    dispute_description: str,
    verification_result: Dict[str, Any],
) -> Dict[str, Any]:
    return impl.generate_evidence_summary(
        transaction_details, dispute_description, verification_result
    )


@mcp.tool(
    name="recommend_resolution",
    description="Recommend an appropriate resolution action, priority, timeline, and next steps.",
)
def recommend_resolution(
    dispute_category: str,
    transaction_status: str,
    evidence_summary: Dict[str, Any],
) -> Dict[str, Any]:
    return impl.recommend_resolution(
        dispute_category, transaction_status, evidence_summary
    )


@mcp.tool(
    name="generate_complaint_letter",
    description="Generate a formal complaint letter that the user can review and submit to their payment provider.",
)
def generate_complaint_letter(
    transaction_details: Dict[str, Any],
    dispute_description: str,
    dispute_category: str,
    recommended_resolution: Dict[str, Any],
) -> Dict[str, Any]:
    return impl.generate_complaint_letter(
        transaction_details, dispute_description, dispute_category, recommended_resolution
    )


if __name__ == "__main__":
    mcp.run(transport="stdio")

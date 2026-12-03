import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict
from sqlalchemy.orm import Session

from app.agent.dispute_agent import run_dispute_resolution_workflow
from app.models import Dispute, McpActivityLog, ResolutionReport, Transaction
from app.schemas import DisputeCreate


def _generate_dispute_id(db: Session) -> str:
    count = db.query(Dispute).count() + 1001
    candidate = f"DSP-2026-{count}"
    while db.query(Dispute).filter(Dispute.dispute_id == candidate).first():
        candidate = f"DSP-2026-{uuid.uuid4().hex[:4].upper()}"
    return candidate


async def create_and_resolve_dispute(payload: DisputeCreate, db: Session) -> Dict[str, Any]:
    """Run the MCP-powered AI agent workflow, persist Dispute + ResolutionReport in SQLite, and return full details."""
    dispute_id = _generate_dispute_id(db)
    now = datetime.now(timezone.utc)

    workflow_result = await run_dispute_resolution_workflow(
        {
            "transaction_id": payload.transaction_id,
            "payment_method": payload.payment_method,
            "amount": payload.amount,
            "transaction_date": payload.transaction_date,
            "merchant": payload.merchant,
            "category": payload.category,
            "description": payload.description,
        }
    )

    merged_tx = workflow_result["merged_transaction"]

    dispute = Dispute(
        dispute_id=dispute_id,
        transaction_id=payload.transaction_id.strip(),
        merchant=merged_tx.get("merchant") or payload.merchant,
        amount=float(merged_tx.get("amount") or payload.amount),
        payment_method=merged_tx.get("payment_method") or payload.payment_method,
        transaction_date=merged_tx.get("transaction_date") or payload.transaction_date,
        category=workflow_result["resolved_category"],
        description=payload.description.strip(),
        status="Submitted",
        created_at=now,
    )
    db.add(dispute)
    db.flush()

    report = ResolutionReport(
        dispute_id=dispute_id,
        ai_analysis=workflow_result["ai_analysis"],
        verification_result=json.dumps(workflow_result["verification_result"], indent=2),
        likely_cause=workflow_result["likely_cause"],
        evidence_summary=json.dumps(workflow_result["evidence_summary"], indent=2),
        recommended_resolution=json.dumps(workflow_result["recommended_resolution"], indent=2),
        complaint_letter=workflow_result["complaint_letter"],
        tools_used=json.dumps(workflow_result["tools_used"]),
        created_at=now,
    )
    db.add(report)

    for trace in workflow_result["tools_used"]:
        db.add(
            McpActivityLog(
                dispute_id=dispute_id,
                tool_name=trace["tool_name"],
                summary=f"{trace['label']}: {trace['output_summary']}",
                status="success",
                duration_ms=trace.get("duration_ms", 0),
                created_at=now,
            )
        )

    db.commit()
    db.refresh(dispute)
    db.refresh(report)

    tx = (
        db.query(Transaction)
        .filter(Transaction.transaction_id.ilike(dispute.transaction_id))
        .first()
    )

    return {
        "dispute": dispute,
        "transaction": tx,
        "report": report,
        "ai_mode": workflow_result["ai_mode"],
    }


def serialize_report(report: ResolutionReport) -> Dict[str, Any]:
    return {
        "id": report.id,
        "dispute_id": report.dispute_id,
        "ai_analysis": report.ai_analysis,
        "verification_result": report.verification_result,
        "likely_cause": report.likely_cause,
        "evidence_summary": report.evidence_summary,
        "recommended_resolution": report.recommended_resolution,
        "complaint_letter": report.complaint_letter,
        "tools_used": json.loads(report.tools_used) if report.tools_used else [],
        "created_at": report.created_at,
    }

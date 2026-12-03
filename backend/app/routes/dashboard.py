from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Dispute, McpActivityLog, Transaction

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    disputes = db.query(Dispute).order_by(Dispute.created_at.desc()).all()
    transactions = (
        db.query(Transaction)
        .order_by(Transaction.transaction_date.desc(), Transaction.id.desc())
        .all()
    )
    recent_mcp = (
        db.query(McpActivityLog)
        .order_by(McpActivityLog.created_at.desc(), McpActivityLog.id.desc())
        .limit(8)
        .all()
    )

    total_disputes = len(disputes)
    resolved_disputes = sum(1 for d in disputes if d.status == "Resolved")
    pending_disputes = sum(1 for d in disputes if d.status in ("Submitted", "Under Review"))
    rejected_disputes = sum(1 for d in disputes if d.status == "Rejected")

    status_counts = [
        {"status": "Submitted", "count": sum(1 for d in disputes if d.status == "Submitted")},
        {"status": "Under Review", "count": sum(1 for d in disputes if d.status == "Under Review")},
        {"status": "Resolved", "count": resolved_disputes},
        {"status": "Rejected", "count": rejected_disputes},
    ]

    category_map = {}
    for d in disputes:
        category_map[d.category] = category_map.get(d.category, 0) + 1
    category_breakdown = [
        {"category": k, "count": v} for k, v in category_map.items()
    ]

    total_disputed_amount = sum(float(d.amount or 0) for d in disputes)

    return {
        "kpis": {
            "total_disputes": total_disputes,
            "resolved_disputes": resolved_disputes,
            "pending_disputes": pending_disputes,
            "rejected_disputes": rejected_disputes,
            "avg_resolution_time": "2.4 Days",
            "total_disputed_amount": total_disputed_amount,
        },
        "status_chart": status_counts,
        "category_breakdown": category_breakdown,
        "recent_disputes": [
            {
                "dispute_id": d.dispute_id,
                "transaction_id": d.transaction_id,
                "merchant": d.merchant,
                "amount": d.amount,
                "category": d.category,
                "status": d.status,
                "created_at": d.created_at,
            }
            for d in disputes[:5]
        ],
        "recent_transactions": [
            {
                "transaction_id": t.transaction_id,
                "merchant": t.merchant,
                "amount": t.amount,
                "payment_method": t.payment_method,
                "transaction_date": t.transaction_date,
                "status": t.status,
            }
            for t in transactions[:6]
        ],
        "recent_mcp_activity": [
            {
                "id": log.id,
                "dispute_id": log.dispute_id,
                "tool_name": log.tool_name,
                "summary": log.summary,
                "status": log.status,
                "duration_ms": log.duration_ms,
                "created_at": log.created_at,
            }
            for log in recent_mcp
        ],
    }

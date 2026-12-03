from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Dispute, ResolutionReport, Transaction
from app.schemas import (
    DisputeCreate,
    DisputeDetailOut,
    DisputeOut,
    DisputeStatusUpdate,
)
from app.services.pdf_service import generate_dispute_pdf
from app.services.resolution_service import create_and_resolve_dispute, serialize_report

router = APIRouter(prefix="/api", tags=["Disputes & AI Resolution"])


def _build_detail_response(
    dispute: Dispute,
    report: Optional[ResolutionReport],
    tx: Optional[Transaction],
    ai_mode: Optional[str] = None,
) -> dict:
    mode = ai_mode or (f"openai ({settings.MODEL_NAME})" if settings.ai_enabled else "rule_based_fallback")
    return {
        "dispute": dispute,
        "transaction": tx,
        "report": serialize_report(report) if report else None,
        "ai_mode": mode,
        "disclaimer": (
            "This report is an AI-generated recommendation based on simulated demo transaction data. "
            "It does not verify real bank records, and the final dispute decision belongs solely to your payment provider or bank."
        ),
    }


@router.post("/disputes", response_model=DisputeDetailOut, status_code=201)
async def create_dispute(payload: DisputeCreate, db: Session = Depends(get_db)):
    result = await create_and_resolve_dispute(payload, db)
    return _build_detail_response(
        result["dispute"],
        result["report"],
        result["transaction"],
        ai_mode=result["ai_mode"],
    )


@router.post("/resolve-dispute", response_model=DisputeDetailOut, status_code=201)
async def resolve_dispute(payload: DisputeCreate, db: Session = Depends(get_db)):
    result = await create_and_resolve_dispute(payload, db)
    return _build_detail_response(
        result["dispute"],
        result["report"],
        result["transaction"],
        ai_mode=result["ai_mode"],
    )


@router.get("/disputes", response_model=List[DisputeOut])
def list_disputes(
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Dispute)
    if status and status != "All":
        query = query.filter(Dispute.status == status)
    if category and category != "All":
        query = query.filter(Dispute.category == category)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Dispute.dispute_id.ilike(term))
            | (Dispute.transaction_id.ilike(term))
            | (Dispute.merchant.ilike(term))
            | (Dispute.description.ilike(term))
        )
    return query.order_by(Dispute.created_at.desc(), Dispute.id.desc()).all()


@router.get("/disputes/{dispute_id}", response_model=DisputeDetailOut)
def get_dispute_detail(dispute_id: str, db: Session = Depends(get_db)):
    dispute = (
        db.query(Dispute)
        .filter(Dispute.dispute_id.ilike(dispute_id.strip()))
        .first()
    )
    if not dispute:
        raise HTTPException(status_code=404, detail=f"Dispute '{dispute_id}' not found.")

    report = (
        db.query(ResolutionReport)
        .filter(ResolutionReport.dispute_id == dispute.dispute_id)
        .first()
    )
    tx = (
        db.query(Transaction)
        .filter(Transaction.transaction_id.ilike(dispute.transaction_id))
        .first()
    )
    return _build_detail_response(dispute, report, tx)


@router.patch("/disputes/{dispute_id}/status", response_model=DisputeOut)
def update_dispute_status(
    dispute_id: str,
    payload: DisputeStatusUpdate,
    db: Session = Depends(get_db),
):
    dispute = (
        db.query(Dispute)
        .filter(Dispute.dispute_id.ilike(dispute_id.strip()))
        .first()
    )
    if not dispute:
        raise HTTPException(status_code=404, detail=f"Dispute '{dispute_id}' not found.")
    dispute.status = payload.status
    db.commit()
    db.refresh(dispute)
    return dispute


@router.get("/disputes/{dispute_id}/pdf")
def download_dispute_pdf(dispute_id: str, db: Session = Depends(get_db)):
    dispute = (
        db.query(Dispute)
        .filter(Dispute.dispute_id.ilike(dispute_id.strip()))
        .first()
    )
    if not dispute:
        raise HTTPException(status_code=404, detail=f"Dispute '{dispute_id}' not found.")

    report = (
        db.query(ResolutionReport)
        .filter(ResolutionReport.dispute_id == dispute.dispute_id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Resolution report not found for this dispute.")

    tx = (
        db.query(Transaction)
        .filter(Transaction.transaction_id.ilike(dispute.transaction_id))
        .first()
    )
    pdf_bytes = generate_dispute_pdf(dispute, report, tx)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{dispute.dispute_id}_Resolution_Report.pdf"'
        },
    )

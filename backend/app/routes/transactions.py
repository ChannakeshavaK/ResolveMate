from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Transaction
from app.schemas import TransactionOut

router = APIRouter(prefix="/api/transactions", tags=["Transactions"])


@router.get("", response_model=List[TransactionOut])
def list_transactions(
    status: Optional[str] = Query(default=None),
    payment_method: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Transaction)
    if status and status != "All":
        query = query.filter(Transaction.status == status)
    if payment_method and payment_method != "All":
        query = query.filter(Transaction.payment_method == payment_method)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            (Transaction.transaction_id.ilike(term))
            | (Transaction.merchant.ilike(term))
            | (Transaction.payment_method.ilike(term))
        )
    return query.order_by(Transaction.transaction_date.desc(), Transaction.id.desc()).all()


@router.get("/{transaction_id}", response_model=TransactionOut)
def get_transaction(transaction_id: str, db: Session = Depends(get_db)):
    tx = (
        db.query(Transaction)
        .filter(Transaction.transaction_id.ilike(transaction_id.strip()))
        .first()
    )
    if not tx:
        raise HTTPException(
            status_code=404,
            detail=f"Simulated transaction '{transaction_id}' not found.",
        )
    return tx

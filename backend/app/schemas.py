from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, Field


class TransactionOut(BaseModel):
    id: int
    transaction_id: str
    merchant: str
    amount: float
    payment_method: str
    transaction_date: str
    status: str
    upi_ref: Optional[str] = None
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class DisputeCreate(BaseModel):
    transaction_id: str = Field(..., min_length=3, max_length=64)
    payment_method: str = Field(..., min_length=2, max_length=64)
    amount: float = Field(..., gt=0)
    transaction_date: str = Field(..., min_length=4, max_length=32)
    merchant: str = Field(..., min_length=2, max_length=128)
    category: str = Field(..., min_length=2, max_length=64)
    description: str = Field(..., min_length=5)


class DisputeStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(Submitted|Under Review|Resolved|Rejected)$")


class ToolCallTrace(BaseModel):
    step: int
    tool_name: str
    label: str
    status: str
    duration_ms: int
    input_summary: str
    output_summary: str
    data: Optional[dict[str, Any]] = None


class ResolutionReportOut(BaseModel):
    id: int
    dispute_id: str
    ai_analysis: str
    verification_result: str
    likely_cause: str
    evidence_summary: str
    recommended_resolution: str
    complaint_letter: str
    tools_used: List[dict[str, Any]]
    created_at: datetime


class DisputeOut(BaseModel):
    id: int
    dispute_id: str
    transaction_id: str
    merchant: Optional[str] = None
    amount: Optional[float] = None
    payment_method: Optional[str] = None
    transaction_date: Optional[str] = None
    category: str
    description: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class DisputeDetailOut(BaseModel):
    dispute: DisputeOut
    transaction: Optional[TransactionOut] = None
    report: Optional[ResolutionReportOut] = None
    ai_mode: str = "rule_based_fallback"
    disclaimer: str = (
        "This report is an AI-generated recommendation based on simulated demo transaction data. "
        "It does not verify real bank records, and the final dispute decision belongs solely to your payment provider or bank."
    )


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    dispute_id: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    mode: str
    suggestions: List[str] = []

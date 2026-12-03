from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, Integer, String, Text

from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(64), unique=True, index=True, nullable=False)
    merchant = Column(String(128), nullable=False)
    amount = Column(Float, nullable=False)
    payment_method = Column(String(64), nullable=False)
    transaction_date = Column(String(32), nullable=False)
    status = Column(String(32), nullable=False)  # Successful, Failed, Pending, Refunded
    upi_ref = Column(String(64), nullable=True)
    notes = Column(String(256), nullable=True)


class Dispute(Base):
    __tablename__ = "disputes"

    id = Column(Integer, primary_key=True, index=True)
    dispute_id = Column(String(64), unique=True, index=True, nullable=False)
    transaction_id = Column(String(64), index=True, nullable=False)
    merchant = Column(String(128), nullable=True)
    amount = Column(Float, nullable=True)
    payment_method = Column(String(64), nullable=True)
    transaction_date = Column(String(32), nullable=True)
    category = Column(String(64), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(32), default="Submitted", nullable=False)  # Submitted, Under Review, Resolved, Rejected
    created_at = Column(DateTime, default=utcnow, nullable=False)


class ResolutionReport(Base):
    __tablename__ = "resolution_reports"

    id = Column(Integer, primary_key=True, index=True)
    dispute_id = Column(String(64), unique=True, index=True, nullable=False)
    ai_analysis = Column(Text, nullable=False)
    verification_result = Column(Text, nullable=False)
    likely_cause = Column(Text, nullable=False)
    evidence_summary = Column(Text, nullable=False)
    recommended_resolution = Column(Text, nullable=False)
    complaint_letter = Column(Text, nullable=False)
    tools_used = Column(Text, nullable=False)  # JSON string
    created_at = Column(DateTime, default=utcnow, nullable=False)


class McpActivityLog(Base):
    __tablename__ = "mcp_activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    dispute_id = Column(String(64), index=True, nullable=True)
    tool_name = Column(String(64), nullable=False)
    summary = Column(String(256), nullable=False)
    status = Column(String(32), default="success", nullable=False)
    duration_ms = Column(Integer, default=0, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)

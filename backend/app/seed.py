import json
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import Dispute, McpActivityLog, ResolutionReport, Transaction
from mcp_server import tools as mcp_tools


DEMO_TRANSACTIONS = [
    {
        "transaction_id": "TXN20261101",
        "merchant": "Swiggy Instamart",
        "amount": 649.00,
        "payment_method": "UPI",
        "transaction_date": "2026-11-28",
        "status": "Successful",
        "upi_ref": "UTR432198765401",
        "notes": "Completed grocery order via GPay UPI",
    },
    {
        "transaction_id": "TXN20261102",
        "merchant": "Zomato Foods",
        "amount": 1280.00,
        "payment_method": "UPI",
        "transaction_date": "2026-11-29",
        "status": "Failed",
        "upi_ref": "UTR432198765402",
        "notes": "Timeout at beneficiary bank switch during checkout",
    },
    {
        "transaction_id": "TXN20261103",
        "merchant": "IRCTC Rail Connect",
        "amount": 2450.00,
        "payment_method": "Net Banking",
        "transaction_date": "2026-11-29",
        "status": "Pending",
        "upi_ref": "NB883201945112",
        "notes": "Ticket status not confirmed; payment gateway awaiting reconciliation",
    },
    {
        "transaction_id": "TXN20261104",
        "merchant": "Flipkart Marketplace",
        "amount": 3499.00,
        "payment_method": "Debit Card",
        "transaction_date": "2026-11-25",
        "status": "Refunded",
        "upi_ref": "ARN745120984311",
        "notes": "Order cancelled before dispatch; gateway logged refund",
    },
    {
        "transaction_id": "TXN20261105",
        "merchant": "Airtel Prepaid Recharge",
        "amount": 799.00,
        "payment_method": "UPI",
        "transaction_date": "2026-11-30",
        "status": "Successful",
        "upi_ref": "UTR432198765405",
        "notes": "First recharge attempt debited",
    },
    {
        "transaction_id": "TXN20261106",
        "merchant": "Airtel Prepaid Recharge",
        "amount": 799.00,
        "payment_method": "UPI",
        "transaction_date": "2026-11-30",
        "status": "Successful",
        "upi_ref": "UTR432198765406",
        "notes": "Second debit 40 seconds later for identical plan",
    },
    {
        "transaction_id": "TXN20261107",
        "merchant": "Amazon India",
        "amount": 14999.00,
        "payment_method": "Credit Card",
        "transaction_date": "2026-12-01",
        "status": "Successful",
        "upi_ref": "CCAUTH99201441",
        "notes": "High-value electronics purchase alert",
    },
    {
        "transaction_id": "TXN20261108",
        "merchant": "Uber India Rides",
        "amount": 342.50,
        "payment_method": "Wallet",
        "transaction_date": "2026-12-01",
        "status": "Successful",
        "upi_ref": "WLT771029384",
        "notes": "Cab fare auto-deducted from Paytm Wallet",
    },
    {
        "transaction_id": "TXN20261109",
        "merchant": "BESCOM Electricity Bill",
        "amount": 1840.00,
        "payment_method": "UPI",
        "transaction_date": "2026-12-02",
        "status": "Failed",
        "upi_ref": "UTR432198765409",
        "notes": "Biller switch declined due to session expiry",
    },
    {
        "transaction_id": "TXN20261110",
        "merchant": "BookMyShow",
        "amount": 920.00,
        "payment_method": "Debit Card",
        "transaction_date": "2026-12-02",
        "status": "Pending",
        "upi_ref": "DC5510293847",
        "notes": "Seats released while card 3DS confirmation delayed",
    },
    {
        "transaction_id": "TXN20261111",
        "merchant": "BigBasket Daily",
        "amount": 1150.00,
        "payment_method": "Wallet",
        "transaction_date": "2026-11-27",
        "status": "Refunded",
        "upi_ref": "WLT771029900",
        "notes": "Partial out-of-stock cancellation refund issued",
    },
    {
        "transaction_id": "TXN20261112",
        "merchant": "Myntra Fashion",
        "amount": 2199.00,
        "payment_method": "Credit Card",
        "transaction_date": "2026-12-03",
        "status": "Successful",
        "upi_ref": "CCAUTH99208812",
        "notes": "Apparel checkout completed",
    },
]


DEMO_DISPUTES = [
    {
        "dispute_id": "DSP-2026-1001",
        "transaction_id": "TXN20261102",
        "category": "Failed Transaction",
        "description": "₹1,280 was debited from my bank via UPI while ordering on Zomato Foods, but the app showed payment failed and no order was placed.",
        "status": "Resolved",
        "days_ago": 4,
    },
    {
        "dispute_id": "DSP-2026-1002",
        "transaction_id": "TXN20261103",
        "category": "Money Deducted but Not Received",
        "description": "Net banking debited ₹2,450 for IRCTC train ticket booking, but the ticket was not generated and IRCTC says payment not received.",
        "status": "Under Review",
        "days_ago": 3,
    },
    {
        "dispute_id": "DSP-2026-1003",
        "transaction_id": "TXN20261106",
        "category": "Duplicate Payment",
        "description": "I got charged twice for ₹799 Airtel Prepaid Recharge on 2026-11-30 because the first UPI screen froze and I retried.",
        "status": "Submitted",
        "days_ago": 2,
    },
    {
        "dispute_id": "DSP-2026-1004",
        "transaction_id": "TXN20261104",
        "category": "Refund Not Received",
        "description": "Cancelled my Flipkart Marketplace order worth ₹3,499 five days ago. Flipkart shows Refunded, but my Debit Card account has not received it.",
        "status": "Under Review",
        "days_ago": 2,
    },
    {
        "dispute_id": "DSP-2026-1005",
        "transaction_id": "TXN20261108",
        "category": "Incorrect Amount",
        "description": "Estimated Uber cab fare was ₹210, but ₹342.50 was deducted from my wallet without route change justification.",
        "status": "Rejected",
        "days_ago": 1,
    },
]


def seed_database(db: Session) -> None:
    """Populate initial simulated transactions, disputes, and resolution reports if empty."""
    existing_tx_count = db.query(Transaction).count()
    if existing_tx_count == 0:
        for item in DEMO_TRANSACTIONS:
            db.add(Transaction(**item))
        db.commit()

    existing_dispute_count = db.query(Dispute).count()
    if existing_dispute_count == 0:
        now = datetime.now(timezone.utc)
        for idx, item in enumerate(DEMO_DISPUTES, start=1):
            tx = (
                db.query(Transaction)
                .filter(Transaction.transaction_id == item["transaction_id"])
                .first()
            )
            created_at = now - timedelta(days=item["days_ago"])
            dispute = Dispute(
                dispute_id=item["dispute_id"],
                transaction_id=item["transaction_id"],
                merchant=tx.merchant if tx else "Demo Merchant",
                amount=tx.amount if tx else 0.0,
                payment_method=tx.payment_method if tx else "UPI",
                transaction_date=tx.transaction_date if tx else "2026-12-01",
                category=item["category"],
                description=item["description"],
                status=item["status"],
                created_at=created_at,
            )
            db.add(dispute)
            db.flush()

            # Build realistic report using the same deterministic MCP tool logic
            tx_details = mcp_tools.get_transaction_details(item["transaction_id"])
            ver = mcp_tools.verify_transaction_status(item["transaction_id"])
            cls_res = mcp_tools.classify_dispute(item["description"], tx_details)
            dup = mcp_tools.check_duplicate_transaction(item["transaction_id"])
            ev = mcp_tools.generate_evidence_summary(tx_details, item["description"], ver)
            rec = mcp_tools.recommend_resolution(
                item["category"], ver.get("status", "Unknown"), ev
            )
            letter = mcp_tools.generate_complaint_letter(
                tx_details, item["description"], item["category"], rec
            )

            tools_trace = [
                {
                    "step": 1,
                    "tool_name": "get_transaction_details",
                    "label": "Transaction details retrieved",
                    "status": "completed",
                    "duration_ms": 18 + idx * 3,
                    "input_summary": f"transaction_id={item['transaction_id']}",
                    "output_summary": f"Found {tx_details.get('merchant')} ({tx_details.get('amount_formatted')})",
                },
                {
                    "step": 2,
                    "tool_name": "verify_transaction_status",
                    "label": "Transaction status verified (simulated)",
                    "status": "completed",
                    "duration_ms": 22 + idx * 2,
                    "input_summary": f"transaction_id={item['transaction_id']}",
                    "output_summary": f"Simulated status: {ver.get('status')}",
                },
                {
                    "step": 3,
                    "tool_name": "classify_dispute",
                    "label": "Dispute classified",
                    "status": "completed",
                    "duration_ms": 15,
                    "input_summary": "complaint + transaction context",
                    "output_summary": f"Category: {cls_res.get('dispute_type')}",
                },
                {
                    "step": 4,
                    "tool_name": "check_duplicate_transaction",
                    "label": "Duplicate payment check completed",
                    "status": "completed",
                    "duration_ms": 19,
                    "input_summary": f"transaction_id={item['transaction_id']}",
                    "output_summary": dup.get("note", "Checked"),
                },
                {
                    "step": 5,
                    "tool_name": "generate_evidence_summary",
                    "label": "Evidence summary generated",
                    "status": "completed",
                    "duration_ms": 21,
                    "input_summary": "tx + verification + description",
                    "output_summary": ev.get("readiness_score", "Compiled"),
                },
                {
                    "step": 6,
                    "tool_name": "recommend_resolution",
                    "label": "Resolution recommendation created",
                    "status": "completed",
                    "duration_ms": 14,
                    "input_summary": f"category={item['category']}, status={ver.get('status')}",
                    "output_summary": rec.get("recommended_action", "Generated"),
                },
                {
                    "step": 7,
                    "tool_name": "generate_complaint_letter",
                    "label": "Complaint letter drafted",
                    "status": "completed",
                    "duration_ms": 16,
                    "input_summary": f"subject={letter.get('subject')}",
                    "output_summary": "Formal complaint letter ready for review",
                },
            ]

            ai_analysis = (
                f"ResolveMate analyzed dispute {item['dispute_id']} for transaction {item['transaction_id']} "
                f"({tx_details.get('merchant')}, {tx_details.get('amount_formatted')}). "
                f"Simulated verification confirms status '{ver.get('status')}'. "
                f"{dup.get('note', '')} {rec.get('explanation', '')}"
            )

            report = ResolutionReport(
                dispute_id=item["dispute_id"],
                ai_analysis=ai_analysis.strip(),
                verification_result=json.dumps(ver, indent=2),
                likely_cause=cls_res.get("explanation", "Payment rail discrepancy."),
                evidence_summary=json.dumps(ev, indent=2),
                recommended_resolution=json.dumps(rec, indent=2),
                complaint_letter=letter["letter_body"],
                tools_used=json.dumps(tools_trace),
                created_at=created_at,
            )
            db.add(report)

            for trace in tools_trace:
                db.add(
                    McpActivityLog(
                        dispute_id=item["dispute_id"],
                        tool_name=trace["tool_name"],
                        summary=f"{trace['label']}: {trace['output_summary']}",
                        status="success",
                        duration_ms=trace["duration_ms"],
                        created_at=created_at,
                    )
                )

        db.commit()

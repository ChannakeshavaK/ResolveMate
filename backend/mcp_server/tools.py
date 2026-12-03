import json
import sqlite3
from pathlib import Path
from typing import Any, Dict, List, Optional

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BASE_DIR / "resolvemate.db"


def _format_inr(amount: Any) -> str:
    try:
        value = float(amount)
    except (TypeError, ValueError):
        return "₹0.00"
    sign = "-" if value < 0 else ""
    value = abs(value)
    whole, dec = f"{value:.2f}".split(".")
    if len(whole) <= 3:
        formatted = whole
    else:
        last3 = whole[-3:]
        rest = whole[:-3]
        groups = []
        while len(rest) > 2:
            groups.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.append(rest)
        formatted = ",".join(reversed(groups)) + "," + last3
    return f"{sign}₹{formatted}.{dec}"


def _get_connection(db_path: Optional[Path] = None) -> sqlite3.Connection:
    path = db_path or DEFAULT_DB_PATH
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    return conn


def get_transaction_details(transaction_id: str) -> Dict[str, Any]:
    """Retrieve simulated transaction details from the SQLite database."""
    tx_id = (transaction_id or "").strip()
    if not tx_id:
        return {"found": False, "error": "transaction_id is required"}

    if not DEFAULT_DB_PATH.exists():
        return {
            "found": False,
            "simulated_ledger": True,
            "transaction_id": tx_id,
            "message": "Simulated ledger database has not been initialized yet.",
        }

    with _get_connection() as conn:
        row = conn.execute(
            """
            SELECT transaction_id, merchant, amount, payment_method, transaction_date, status, upi_ref, notes
            FROM transactions
            WHERE UPPER(transaction_id) = UPPER(?)
            """,
            (tx_id,),
        ).fetchone()

    if not row:
        return {
            "found": False,
            "simulated_ledger": True,
            "transaction_id": tx_id,
            "message": f"Transaction '{tx_id}' was not found in the simulated demo ledger. Evaluating with user-submitted transaction details.",
        }

    data = dict(row)
    data["found"] = True
    data["simulated_ledger"] = True
    data["amount_formatted"] = _format_inr(data["amount"])
    return data


def verify_transaction_status(transaction_id: str) -> Dict[str, Any]:
    """Verify the simulated status of a transaction in the demo payment ledger."""
    tx = get_transaction_details(transaction_id)
    if not tx.get("found"):
        return {
            "transaction_id": transaction_id,
            "verified_in_simulated_ledger": False,
            "status": "Unverified (Not in Demo Ledger)",
            "is_settled": False,
            "settlement_note": (
                "No matching record exists in ResolveMate's simulated transaction ledger. "
                "User-provided transaction inputs are used for preliminary guidance only."
            ),
            "simulation_disclaimer": "Simulated verification only — no live bank or NPCI API was queried.",
        }

    status = tx["status"]
    notes_by_status = {
        "Successful": (
            f"Simulated ledger shows status 'Successful' for {tx['merchant']} ({tx['amount_formatted']}). "
            "Funds cleared on the simulated payment rail."
        ),
        "Failed": (
            f"Simulated ledger shows status 'Failed' for {tx['merchant']} ({tx['amount_formatted']}). "
            "If the customer's bank account was debited, this typically indicates a mid-flight settlement failure requiring auto-reversal or chargeback."
        ),
        "Pending": (
            f"Simulated ledger shows status 'Pending' for {tx['merchant']} ({tx['amount_formatted']}). "
            "Settlement acknowledgement between issuing bank and beneficiary bank is incomplete."
        ),
        "Refunded": (
            f"Simulated ledger shows status 'Refunded' for {tx['merchant']} ({tx['amount_formatted']}). "
            "A refund entry has already been logged in the simulated payment gateway."
        ),
    }

    return {
        "transaction_id": tx["transaction_id"],
        "verified_in_simulated_ledger": True,
        "status": status,
        "payment_method": tx["payment_method"],
        "merchant": tx["merchant"],
        "amount": tx["amount"],
        "amount_formatted": tx["amount_formatted"],
        "transaction_date": tx["transaction_date"],
        "upi_ref": tx.get("upi_ref"),
        "is_settled": status == "Successful",
        "settlement_note": notes_by_status.get(status, f"Simulated status recorded as '{status}'."),
        "simulation_disclaimer": "Simulated verification only — no live bank or NPCI API was queried.",
    }


def classify_dispute(
    dispute_description: str,
    transaction_details: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Classify the payment dispute category and provide a short explanation."""
    desc = (dispute_description or "").lower()
    tx = transaction_details or {}
    status = str(tx.get("status", "")).lower()

    rules = [
        (
            "Duplicate Payment",
            ["duplicate", "twice", "double", "two times", "debited 2", "charged twice"],
            "Description indicates multiple debits for the same merchant purchase or order.",
        ),
        (
            "Unauthorized Transaction",
            ["unauthorized", "unauthorised", "fraud", "didn't make", "did not make", "scam", "unknown", "hacked", "stolen"],
            "Description reports a transaction the account holder did not authorize.",
        ),
        (
            "Money Deducted but Not Received",
            ["deducted", "not received", "receiver didn't", "merchant didn't", "debited but", "receiver not"],
            "Funds appear debited from sender account without confirmed credit to the beneficiary.",
        ),
        (
            "Refund Not Received",
            ["refund", "cancelled", "returned", "reversal not", "money back"],
            "Customer expects a refund after cancellation, return, or reversal that has not arrived.",
        ),
        (
            "Incorrect Amount",
            ["wrong amount", "incorrect amount", "overcharged", "extra amount", "charged more", "mismatch"],
            "Charged transaction amount differs from the agreed invoice or checkout total.",
        ),
        (
            "Failed Transaction",
            ["failed", "declined", "timed out", "timeout", "error", "stuck", "pending"],
            "Transaction encountered a technical failure, timeout, or incomplete settlement.",
        ),
    ]

    matched_signals: List[str] = []
    chosen_category = None
    explanation = ""

    for category, keywords, reason in rules:
        hits = [kw for kw in keywords if kw in desc]
        if hits:
            chosen_category = category
            matched_signals = hits
            explanation = reason
            break

    if not chosen_category:
        if status == "failed":
            chosen_category = "Failed Transaction"
            matched_signals = ["transaction_status:Failed"]
            explanation = "Simulated transaction status is Failed while customer raised a payment concern."
        elif status == "pending":
            chosen_category = "Money Deducted but Not Received"
            matched_signals = ["transaction_status:Pending"]
            explanation = "Simulated transaction remains Pending, commonly corresponding to a debit awaiting settlement."
        elif status == "refunded":
            chosen_category = "Refund Not Received"
            matched_signals = ["transaction_status:Refunded"]
            explanation = "Simulated gateway shows Refunded, suggesting a delay in credit posting to the customer's bank."
        else:
            chosen_category = "Other"
            matched_signals = ["general_dispute"]
            explanation = "General merchant or payment service dispute requiring manual review with supporting documents."

    return {
        "dispute_type": chosen_category,
        "confidence": "High" if len(matched_signals) >= 1 and chosen_category != "Other" else "Medium",
        "matched_signals": matched_signals,
        "explanation": explanation,
    }


def check_duplicate_transaction(transaction_id: str) -> Dict[str, Any]:
    """Check simulated ledger for another transaction with the same merchant, amount, and date."""
    tx = get_transaction_details(transaction_id)
    if not tx.get("found"):
        return {
            "transaction_id": transaction_id,
            "duplicate_detected": False,
            "match_count": 0,
            "matching_transactions": [],
            "note": "Cannot cross-check duplicates in simulated ledger because the primary transaction ID is not in the demo dataset.",
        }

    with _get_connection() as conn:
        rows = conn.execute(
            """
            SELECT transaction_id, merchant, amount, payment_method, transaction_date, status, upi_ref
            FROM transactions
            WHERE UPPER(transaction_id) != UPPER(?)
              AND LOWER(merchant) = LOWER(?)
              AND ABS(amount - ?) < 0.01
              AND transaction_date = ?
            """,
            (tx["transaction_id"], tx["merchant"], float(tx["amount"]), tx["transaction_date"]),
        ).fetchall()

    matches = [dict(r) for r in rows]
    for m in matches:
        m["amount_formatted"] = _format_inr(m["amount"])

    duplicate_detected = len(matches) > 0
    note = (
        f"Possible duplicate detected: found {len(matches)} other transaction(s) to {tx['merchant']} "
        f"for {tx['amount_formatted']} on {tx['transaction_date']}."
        if duplicate_detected
        else f"No duplicate transaction found for {tx['merchant']} ({tx['amount_formatted']}) on {tx['transaction_date']}."
    )

    return {
        "transaction_id": tx["transaction_id"],
        "duplicate_detected": duplicate_detected,
        "match_count": len(matches),
        "matching_transactions": matches,
        "note": note,
    }


def generate_evidence_summary(
    transaction_details: Dict[str, Any],
    dispute_description: str,
    verification_result: Dict[str, Any],
) -> Dict[str, Any]:
    """Create a structured evidence summary and identify missing supporting proof."""
    tx = transaction_details or {}
    ver = verification_result or {}

    tx_id = tx.get("transaction_id", "N/A")
    merchant = tx.get("merchant", "Unknown Merchant")
    amount_str = tx.get("amount_formatted") or _format_inr(tx.get("amount", 0))
    method = tx.get("payment_method", "Unknown")
    tx_date = tx.get("transaction_date", "Unknown Date")
    status = ver.get("status") or tx.get("status", "Unknown")
    upi_ref = tx.get("upi_ref") or "Not recorded"

    observed_facts = [
        f"Transaction ID: {tx_id}",
        f"Merchant / Receiver: {merchant}",
        f"Amount: {amount_str}",
        f"Payment Method: {method}",
        f"Transaction Date: {tx_date}",
        f"Simulated Ledger Status: {status}",
        f"Reference / UTR (Demo): {upi_ref}",
    ]

    observations = [
        ver.get("settlement_note", "Simulated verification check completed."),
        f"Customer Statement: {(dispute_description or '').strip()[:240]}",
    ]

    missing_evidence = [
        "Bank account / card statement PDF or screenshot showing the debit entry",
        "SMS or email transaction alert from the issuing bank",
    ]

    if method.upper() == "UPI":
        missing_evidence.append("UPI app transaction detail screenshot showing the 12-digit UTR / RRN number")
    elif "card" in method.lower():
        missing_evidence.append("Merchant invoice or checkout confirmation / cancellation receipt")
    else:
        missing_evidence.append("Payment gateway reference receipt or merchant order ID")

    if not ver.get("verified_in_simulated_ledger", False):
        missing_evidence.append("Official transaction reference screenshot (record was not pre-loaded in demo ledger)")

    summary_text = (
        f"Evidence package compiled for {tx_id} ({merchant}, {amount_str} via {method} on {tx_date}). "
        f"Simulated status is '{status}'. To strengthen formal submission with the payment provider, "
        f"attach {len(missing_evidence)} supporting customer documents listed in the checklist."
    )

    return {
        "summary_text": summary_text,
        "observed_facts": observed_facts,
        "observations": observations,
        "missing_evidence_checklist": missing_evidence,
        "readiness_score": "85% (Ready with standard bank statement attachment)"
        if ver.get("verified_in_simulated_ledger")
        else "70% (Attach transaction screenshot for faster review)",
    }


def recommend_resolution(
    dispute_category: str,
    transaction_status: str,
    evidence_summary: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Recommend next resolution steps based on dispute category and simulated status."""
    cat = (dispute_category or "Other").strip()
    status = (transaction_status or "Unknown").strip()

    if cat == "Duplicate Payment":
        action = "Request Duplicate Charge Reversal & Merchant Refund"
        priority = "High"
        timeline = "3–5 business days (simulated typical card/UPI settlement window)"
        steps = [
            "Share both Transaction IDs and UTR/reference numbers with the merchant support desk first.",
            "If the merchant does not reverse the extra debit within 48 hours, raise a duplicate-charge dispute with your payment app or bank.",
            "Attach bank statement showing two identical debits for a single order invoice.",
        ]
        explanation = (
            "Multiple debits for the same merchant and amount usually occur due to a retry during gateway lag. "
            "Payment providers normally refund the duplicate entry once both references are cross-checked."
        )
    elif cat == "Unauthorized Transaction":
        action = "Immediate Card/UPI Block & Formal Fraud Dispute Filing"
        priority = "Urgent"
        timeline = "Report immediately; provisional credit investigation typically takes 5–10 business days"
        steps = [
            "Immediately block or freeze the affected card/UPI handle inside your official banking app.",
            "Call your bank's official 24x7 helpline (never share OTP/PIN) to log an unauthorized transaction complaint.",
            "Submit the generated complaint letter along with a cybercrime acknowledgement (if applicable) to your bank's grievance desk.",
        ]
        explanation = (
            "Unauthorized debits require immediate account protection to prevent further loss and preserve zero/limited liability protections."
        )
    elif cat in ("Failed Transaction", "Money Deducted but Not Received") or status in ("Failed", "Pending"):
        action = "Auto-Reversal Verification & Payment Provider Escalation"
        priority = "High" if status == "Successful" else "Medium"
        timeline = "T+1 to T+5 working days (standard simulated UPI/digital rail auto-reversal period)"
        steps = [
            "Wait up to T+1 business day for automatic bank reversal if the transaction failed or is still pending.",
            "Check your bank passbook/mini-statement rather than relying only on wallet notifications.",
            "If funds are not auto-credited after the reversal window, submit the generated complaint letter with the UTR/Transaction ID.",
        ]
        explanation = (
            f"With simulated status '{status}', a failed or pending leg generally triggers an automated reversal. "
            "Escalation is advised if the credit does not reflect within the standard settlement window."
        )
    elif cat == "Refund Not Received":
        action = "Track Refund ARN / RRN with Issuing Bank"
        priority = "Medium"
        timeline = "5–7 business days from merchant refund initiation"
        steps = [
            "Obtain the Refund Reference Number / ARN (Acquirer Reference Number) from the merchant.",
            "Verify whether the simulated status shows 'Refunded' and allow bank settlement clearing time.",
            "Escalate to your issuing bank with the ARN and complaint letter if 7 working days have elapsed.",
        ]
        explanation = (
            "Merchants often mark a refund complete as soon as it leaves their gateway, while card/bank settlement takes extra clearing days."
        )
    elif cat == "Incorrect Amount":
        action = "Submit Partial Chargeback / Billing Adjustment Request"
        priority = "Medium"
        timeline = "5–7 business days"
        steps = [
            "Compare the checkout invoice/receipt with the debited transaction amount.",
            "Contact merchant billing support with both invoice and payment reference.",
            "If unresolved, file a partial amount discrepancy dispute with your payment provider.",
        ]
        explanation = (
            "Overcharges or fee mismatches can be resolved via a billing adjustment or partial chargeback backed by the original invoice."
        )
    else:
        action = "Submit Formal Dispute Ticket with Supporting Evidence"
        priority = "Medium"
        timeline = "5–7 business days"
        steps = [
            "Review the evidence summary and attach your bank debit alert and merchant receipt.",
            "Raise a formal ticket via your payment provider's in-app Help & Support section.",
            "Keep the complaint reference number for follow-up if needed.",
        ]
        explanation = (
            "Documented submission with clear transaction identifiers gives the payment provider everything needed to investigate."
        )

    return {
        "recommended_action": action,
        "priority": priority,
        "expected_timeline": timeline,
        "step_by_step_plan": steps,
        "explanation": explanation,
        "evidence_readiness": (evidence_summary or {}).get("readiness_score", "Standard"),
    }


def generate_complaint_letter(
    transaction_details: Dict[str, Any],
    dispute_description: str,
    dispute_category: str,
    recommended_resolution: Dict[str, Any],
) -> Dict[str, Any]:
    """Generate a formal, user-reviewable complaint letter for the payment provider."""
    tx = transaction_details or {}
    tx_id = tx.get("transaction_id", "N/A")
    merchant = tx.get("merchant", "Merchant")
    amount_str = tx.get("amount_formatted") or _format_inr(tx.get("amount", 0))
    method = tx.get("payment_method", "Digital Payment")
    tx_date = tx.get("transaction_date", "N/A")
    status = tx.get("status", "N/A")
    upi_ref = tx.get("upi_ref") or "Available in bank statement"
    action = (recommended_resolution or {}).get("recommended_action", "Transaction Investigation & Refund")

    subject = f"Formal Payment Dispute: {dispute_category} – {tx_id} ({amount_str})"
    recipient = f"Customer Grievance Redressal Desk – {method} Payment Provider / Issuing Bank"

    letter_body = f"""Subject: {subject}

To,
The Grievance Redressal Officer,
{method} Payment Support / Issuing Bank

Dear Sir/Madam,

I am writing to formally report a digital payment dispute regarding the following transaction made from my account:

- Transaction ID: {tx_id}
- Payment Method: {method}
- Merchant / Beneficiary: {merchant}
- Transaction Amount: {amount_str}
- Transaction Date: {tx_date}
- Reference / UTR Number: {upi_ref}
- Reported Status: {status}
- Dispute Category: {dispute_category}

Issue Description:
{(dispute_description or '').strip()}

Requested Action:
Based on the transaction details above, I kindly request your team to investigate this matter under "{action}" and either confirm final settlement or initiate the appropriate reversal/refund to my source account at the earliest.

I am enclosing/attaching the relevant transaction screenshot and bank debit alert for your verification. Please acknowledge this complaint and share a grievance reference number for tracking.

Thank you for your prompt assistance.

Sincerely,
[Your Full Name]
[Registered Mobile Number / Email]
[Last 4 Digits of Account / UPI ID — Do NOT include PIN or OTP]"""

    return {
        "subject": subject,
        "recipient": recipient,
        "letter_body": letter_body,
    }


TOOL_CATALOG = [
    {
        "name": "get_transaction_details",
        "title": "Get Transaction Details",
        "description": "Searches the simulated transaction database and retrieves amount, date, merchant, payment method, and status.",
    },
    {
        "name": "verify_transaction_status",
        "title": "Verify Transaction Status",
        "description": "Checks whether the simulated transaction is Successful, Failed, Pending, or Refunded and returns a verification note.",
    },
    {
        "name": "classify_dispute",
        "title": "Classify Dispute",
        "description": "Analyzes the user's complaint and transaction context to classify the payment dispute category.",
    },
    {
        "name": "check_duplicate_transaction",
        "title": "Check Duplicate Transaction",
        "description": "Scans simulated ledger records for matching merchant, amount, and date to detect duplicate payments.",
    },
    {
        "name": "generate_evidence_summary",
        "title": "Generate Evidence Summary",
        "description": "Compiles observed facts, verification notes, and a missing supporting evidence checklist.",
    },
    {
        "name": "recommend_resolution",
        "title": "Recommend Resolution",
        "description": "Recommends the appropriate resolution path, priority, timeline, and action steps.",
    },
    {
        "name": "generate_complaint_letter",
        "title": "Generate Complaint Letter",
        "description": "Drafts a formal, ready-to-review complaint letter for submission to the payment provider.",
    },
]

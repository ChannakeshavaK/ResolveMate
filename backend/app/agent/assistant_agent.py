import re
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Dispute, Transaction
from app.utils.formatting import format_inr


STARTER_SUGGESTIONS = [
    "Why did my UPI transaction fail?",
    "What should I do if money is deducted but not received?",
    "How do I dispute a duplicate payment?",
    "What evidence is required for a payment dispute?",
    "How can I track my dispute?",
]


def _lookup_context(message: str, db: Session, dispute_id: Optional[str]) -> str:
    """Optionally enrich assistant replies with simulated DB records if IDs are mentioned."""
    context_lines: List[str] = []

    tx_match = re.search(r"\b(TXN[A-Z0-9-]+)\b", message, re.IGNORECASE)
    dsp_match = re.search(r"\b(DSP-[A-Z0-9-]+)\b", message, re.IGNORECASE)

    target_dsp = dispute_id or (dsp_match.group(1) if dsp_match else None)
    if target_dsp:
        d = db.query(Dispute).filter(Dispute.dispute_id.ilike(target_dsp)).first()
        if d:
            context_lines.append(
                f"Dispute {d.dispute_id} (Transaction {d.transaction_id}, {d.category}, {format_inr(d.amount or 0)}) "
                f"currently has simulated status '{d.status}'."
            )

    if tx_match:
        tx_id = tx_match.group(1)
        tx = db.query(Transaction).filter(Transaction.transaction_id.ilike(tx_id)).first()
        if tx:
            context_lines.append(
                f"Simulated ledger shows transaction {tx.transaction_id} to {tx.merchant} for {format_inr(tx.amount)} "
                f"via {tx.payment_method} on {tx.transaction_date} has status '{tx.status}'."
            )

    return "\n".join(context_lines)


def _rule_based_chat_reply(message: str, db_context: str) -> str:
    q = message.lower().strip()
    prefix = f"{db_context}\n\n" if db_context else ""

    if any(w in q for w in ["upi", "fail", "failed", "declined", "timeout"]):
        return prefix + (
            "A UPI transaction usually fails due to one of three reasons:\n"
            "1. **Bank Server / NPCI Timeout**: Your bank or the receiver's bank did not respond within the 30-second window.\n"
            "2. **Incorrect PIN / Daily Limit Exceeded**: UPI daily limits (typically ₹1,00,000 or bank-specific lower caps for new handles) or wrong MPIN.\n"
            "3. **Network Drop Mid-Authorization**: Internet switched between Wi-Fi and mobile data during approval.\n\n"
            "**What to do next:** Check your bank statement first. If money was debited on a failed UPI payment, banks normally auto-reverse it within T+1 to T+5 working days. "
            "If it doesn't return, open **New Dispute** in ResolveMate with your Transaction ID to generate a formal complaint letter."
        )

    if any(w in q for w in ["deducted", "not received", "debited", "pending", "stuck"]):
        return prefix + (
            "When money is **deducted but not received** by the merchant or receiver:\n"
            "1. **Check the Transaction Status**: In UPI/cards, 'Pending' means the debit left your bank while settlement confirmation is delayed.\n"
            "2. **Save the 12-Digit UTR / Reference Number**: You can find it inside your payment app's transaction detail screen.\n"
            "3. **Wait for Auto-Reversal Window (T+1 to T+5 days)** before raising a chargeback, unless it's urgent.\n"
            "4. **Use ResolveMate**: Go to **Transaction History** or **New Dispute**, enter the transaction details, and click **Resolve with AI** to compile your evidence checklist and complaint letter."
        )

    if any(w in q for w in ["duplicate", "twice", "double", "two times"]):
        return prefix + (
            "To dispute a **duplicate payment**:\n"
            "1. **Note Both Transaction IDs & UTRs**: Never rely on just one receipt—record both debit entries showing the same merchant, amount, and date.\n"
            "2. **Contact Merchant Support First**: Share both references; merchants often refund the duplicate order automatically once reconciled.\n"
            "3. **Escalate via Bank / Payment App**: If not refunded within 48 hours, submit a duplicate-charge dispute.\n\n"
            "In ResolveMate, our **check_duplicate_transaction** MCP tool automatically scans the simulated ledger for matching merchant + amount + date entries!"
        )

    if any(w in q for w in ["evidence", "proof", "document", "screenshot", "required"]):
        return prefix + (
            "To file a strong digital payment dispute, keep these pieces of evidence ready:\n"
            "- **Transaction ID & UTR / ARN / RRN** (from your UPI app or card receipt)\n"
            "- **Bank Statement or Passbook Screenshot** showing the exact debit amount and date\n"
            "- **SMS / Email Debit Alert** from your issuing bank\n"
            "- **Merchant Order / Failure / Cancellation Screenshot** proving goods/services were not delivered or order was cancelled\n\n"
            "*(Safety reminder: Never share your UPI PIN, CVV, ATM PIN, or OTP with anyone—even support agents.)*"
        )

    if any(w in q for w in ["track", "status", "my dispute", "progress", "where"]):
        return prefix + (
            "You can track all your submitted demo disputes on the **My Disputes** page in the left sidebar:\n"
            "- Search by **Dispute ID** (e.g., `DSP-2026-1001`) or **Transaction ID**.\n"
            "- Filter by status: `Submitted`, `Under Review`, `Resolved`, or `Rejected`.\n"
            "- Click any dispute row to open its full **AI Dispute Resolution Report**, view the MCP tools that were run, copy the complaint letter, or download the PDF report."
        )

    if any(w in q for w in ["refund", "cancelled", "return", "money back"]):
        return prefix + (
            "If a merchant shows **Refunded** but the money hasn't reached your account yet:\n"
            "- **UPI / Wallet refunds** typically take 1–3 working days.\n"
            "- **Debit / Credit Card & Net Banking refunds** typically take 5–7 working days due to issuing bank clearing.\n"
            "- Ask the merchant for the **ARN (Acquirer Reference Number)** or **Refund RRN**, then raise a dispute in ResolveMate to draft a bank follow-up letter."
        )

    if any(w in q for w in ["fraud", "unauthorized", "unauthorised", "scam", "stolen"]):
        return prefix + (
            "For an **unauthorized transaction**, act immediately:\n"
            "1. **Freeze/Block** your card or disable your UPI handle inside your official banking app.\n"
            "2. **Call your bank's official 24x7 helpline** immediately to register a fraud dispute.\n"
            "3. **Do not share OTPs or remote-screen apps** with anyone claiming to reverse the transaction.\n"
            "4. Use ResolveMate's **New Dispute** page (category: *Unauthorized Transaction*) to prepare a structured grievance letter and evidence summary."
        )

    if db_context:
        return (
            f"{db_context}\n\n"
            "Would you like help classifying this issue, checking what evidence to attach, or creating a formal dispute report on the **New Dispute** page?"
        )

    return (
        "I'm **ResolveMate AI Assistant** — I can help you understand digital payment issues and prepare dispute documentation.\n\n"
        "You can ask me about:\n"
        "- Why a **UPI transaction failed** or got stuck as **Pending**\n"
        "- What to do when **money is deducted but not received**\n"
        "- How to handle **duplicate payments** or **missing refunds**\n"
        "- What **evidence** banks require and how to **track your dispute**\n\n"
        "*(Note: ResolveMate is a simulated demo assistant and does not connect to real bank accounts.)*"
    )


def answer_chat_question(message: str, db: Session, dispute_id: Optional[str] = None) -> Dict[str, object]:
    db_context = _lookup_context(message, db, dispute_id)

    if settings.ai_enabled:
        try:
            from openai import OpenAI

            client_kwargs = {"api_key": settings.OPENAI_API_KEY}
            if settings.OPENAI_BASE_URL:
                client_kwargs["base_url"] = settings.OPENAI_BASE_URL
            client = OpenAI(**client_kwargs)

            system_prompt = (
                "You are ResolveMate AI Assistant, a friendly digital payment dispute helper for Indian digital payments (UPI, Cards, Net Banking, Wallets). "
                "Never claim to access real bank accounts, never ask for OTP/PIN/CVV/card numbers, and clearly note simulated status if context is provided. "
                "Keep answers clear, structured, and actionable."
            )
            user_prompt = message if not db_context else f"Simulated DB Context:\n{db_context}\n\nUser Question: {message}"

            resp = client.chat.completions.create(
                model=settings.MODEL_NAME,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.4,
                timeout=20.0,
            )
            reply = (resp.choices[0].message.content or "").strip()
            if reply:
                return {
                    "reply": reply,
                    "mode": f"openai ({settings.MODEL_NAME})",
                    "suggestions": STARTER_SUGGESTIONS,
                }
        except Exception:
            pass

    return {
        "reply": _rule_based_chat_reply(message, db_context),
        "mode": "rule_based_fallback",
        "suggestions": STARTER_SUGGESTIONS,
    }

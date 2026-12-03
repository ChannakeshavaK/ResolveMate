import json
import time
from typing import Any, Dict, List

from app.agent.mcp_client import open_mcp_session, parse_tool_result
from app.config import settings
from app.utils.formatting import format_inr


async def _call_mcp_tool(
    session,
    step_num: int,
    tool_name: str,
    label: str,
    arguments: Dict[str, Any],
    trace_list: List[Dict[str, Any]],
    summarize_fn,
) -> Dict[str, Any]:
    start = time.perf_counter()
    raw_res = await session.call_tool(tool_name, arguments)
    elapsed_ms = max(1, int((time.perf_counter() - start) * 1000))
    parsed = parse_tool_result(raw_res)

    input_preview = ", ".join(
        f"{k}={v if isinstance(v, (str, int, float, bool)) else '[context]'}"
        for k, v in arguments.items()
    )
    trace_list.append(
        {
            "step": step_num,
            "tool_name": tool_name,
            "label": label,
            "status": "completed",
            "duration_ms": elapsed_ms,
            "input_summary": input_preview,
            "output_summary": summarize_fn(parsed),
            "data": parsed,
        }
    )
    return parsed


def _build_llm_enhancement(
    complaint_input: Dict[str, Any],
    tx_context: Dict[str, Any],
    verification: Dict[str, Any],
    classification: Dict[str, Any],
    duplicate_check: Dict[str, Any],
    evidence: Dict[str, Any],
    recommendation: Dict[str, Any],
    complaint_letter: Dict[str, Any],
) -> Dict[str, str]:
    """Optionally polish analysis and complaint letter with an OpenAI-compatible LLM."""
    if not settings.ai_enabled:
        return {}

    try:
        from openai import OpenAI

        client_kwargs: Dict[str, Any] = {"api_key": settings.OPENAI_API_KEY}
        if settings.OPENAI_BASE_URL:
            client_kwargs["base_url"] = settings.OPENAI_BASE_URL

        client = OpenAI(**client_kwargs)
        prompt = (
            "You are ResolveMate, an AI digital payment dispute assistant for a simulated college demo.\n"
            "Strictly respect these rules:\n"
            "1. Never claim that a real bank transaction was verified or that a refund has been initiated.\n"
            "2. Ground everything strictly in the simulated MCP tool outputs below.\n"
            "3. Return valid JSON with keys: ai_analysis, likely_cause, complaint_letter.\n\n"
            f"User Input: {json.dumps(complaint_input)}\n"
            f"Transaction Context: {json.dumps(tx_context)}\n"
            f"Simulated Verification: {json.dumps(verification)}\n"
            f"Classification: {json.dumps(classification)}\n"
            f"Duplicate Check: {json.dumps(duplicate_check)}\n"
            f"Evidence Summary: {json.dumps(evidence)}\n"
            f"Recommended Resolution: {json.dumps(recommendation)}\n"
            f"Draft Letter: {complaint_letter.get('letter_body', '')}\n"
        )

        resp = client.chat.completions.create(
            model=settings.MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": "You produce concise, helpful JSON outputs for digital payment dispute resolution.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
            response_format={"type": "json_object"},
            timeout=20.0,
        )
        content = resp.choices[0].message.content or "{}"
        data = json.loads(content)
        return {
            "ai_analysis": str(data.get("ai_analysis", "")).strip(),
            "likely_cause": str(data.get("likely_cause", "")).strip(),
            "complaint_letter": str(data.get("complaint_letter", "")).strip(),
        }
    except Exception:
        # Fail gracefully to deterministic rule-based output so demo never crashes
        return {}


async def run_dispute_resolution_workflow(complaint_input: Dict[str, Any]) -> Dict[str, Any]:
    """Execute the 10-step MCP-powered AI Agent workflow for a payment dispute."""
    tx_id = complaint_input["transaction_id"].strip()
    user_category = complaint_input["category"].strip()
    description = complaint_input["description"].strip()
    trace_list: List[Dict[str, Any]] = []

    async with open_mcp_session() as session:
        # Step 2: Retrieve Transaction Details via MCP
        tx_details = await _call_mcp_tool(
            session=session,
            step_num=1,
            tool_name="get_transaction_details",
            label="Transaction details retrieved",
            arguments={"transaction_id": tx_id},
            trace_list=trace_list,
            summarize_fn=lambda d: (
                f"Matched {d.get('merchant')} ({d.get('amount_formatted')})"
                if d.get("found")
                else "Not in demo ledger; using user-submitted transaction details"
            ),
        )

        # Merge user-submitted fields when transaction is custom/not in pre-seeded demo ledger
        merged_tx = {
            "transaction_id": tx_id,
            "merchant": tx_details.get("merchant") or complaint_input["merchant"],
            "amount": tx_details.get("amount") or float(complaint_input["amount"]),
            "amount_formatted": tx_details.get("amount_formatted")
            or format_inr(complaint_input["amount"]),
            "payment_method": tx_details.get("payment_method")
            or complaint_input["payment_method"],
            "transaction_date": tx_details.get("transaction_date")
            or complaint_input["transaction_date"],
            "status": tx_details.get("status") or "User Submitted",
            "upi_ref": tx_details.get("upi_ref") or "User Provided",
            "found": tx_details.get("found", False),
        }

        # Step 3: Verify Transaction Status via MCP
        verification = await _call_mcp_tool(
            session=session,
            step_num=2,
            tool_name="verify_transaction_status",
            label="Transaction status verified",
            arguments={"transaction_id": tx_id},
            trace_list=trace_list,
            summarize_fn=lambda d: f"Simulated status: {d.get('status', 'Unverified')}",
        )

        # Step 4: Classify Dispute via MCP
        classification = await _call_mcp_tool(
            session=session,
            step_num=3,
            tool_name="classify_dispute",
            label="Dispute classified",
            arguments={
                "dispute_description": description,
                "transaction_details": merged_tx,
            },
            trace_list=trace_list,
            summarize_fn=lambda d: f"Identified as {d.get('dispute_type', user_category)} ({d.get('confidence', 'Medium')} confidence)",
        )

        resolved_category = (
            user_category
            if user_category and user_category != "Other"
            else classification.get("dispute_type", user_category)
        )

        # Step 5: Check for Duplicate Payments via MCP
        duplicate_check = await _call_mcp_tool(
            session=session,
            step_num=4,
            tool_name="check_duplicate_transaction",
            label="Duplicate payment check completed",
            arguments={"transaction_id": tx_id},
            trace_list=trace_list,
            summarize_fn=lambda d: (
                f"Duplicate detected ({d.get('match_count', 0)} match)"
                if d.get("duplicate_detected")
                else "No duplicate entry found in simulated ledger"
            ),
        )

        # Step 6: Generate Evidence Summary via MCP
        evidence = await _call_mcp_tool(
            session=session,
            step_num=5,
            tool_name="generate_evidence_summary",
            label="Evidence summary generated",
            arguments={
                "transaction_details": merged_tx,
                "dispute_description": description,
                "verification_result": verification,
            },
            trace_list=trace_list,
            summarize_fn=lambda d: d.get("readiness_score", "Evidence checklist compiled"),
        )

        # Step 7: Recommend Resolution via MCP
        recommendation = await _call_mcp_tool(
            session=session,
            step_num=6,
            tool_name="recommend_resolution",
            label="Resolution recommendation created",
            arguments={
                "dispute_category": resolved_category,
                "transaction_status": verification.get("status", merged_tx["status"]),
                "evidence_summary": evidence,
            },
            trace_list=trace_list,
            summarize_fn=lambda d: d.get("recommended_action", "Resolution plan generated"),
        )

        # Step 8: Generate Complaint Letter via MCP
        complaint_letter_res = await _call_mcp_tool(
            session=session,
            step_num=7,
            tool_name="generate_complaint_letter",
            label="Complaint letter drafted",
            arguments={
                "transaction_details": merged_tx,
                "dispute_description": description,
                "dispute_category": resolved_category,
                "recommended_resolution": recommendation,
            },
            trace_list=trace_list,
            summarize_fn=lambda d: f"Drafted: {d.get('subject', 'Payment Dispute Letter')}",
        )

    # Rule-based comprehensive synthesis (fallback & baseline)
    dup_note = (
        f" Duplicate scan flagged {duplicate_check.get('match_count', 0)} matching transaction(s) in the simulated ledger."
        if duplicate_check.get("duplicate_detected")
        else ""
    )
    classified_note = (
        f" AI classifier detected signals matching '{classification.get('dispute_type')}'."
        if classification.get("dispute_type")
        else ""
    )
    ai_analysis = (
        f"ResolveMate evaluated transaction {tx_id} ({merged_tx['merchant']}, "
        f"{merged_tx['amount_formatted']} via {merged_tx['payment_method']} on {merged_tx['transaction_date']}). "
        f"Simulated ledger verification reports status '{verification.get('status')}'. "
        f"{verification.get('settlement_note', '')}{classified_note}{dup_note} "
        f"Recommended action: {recommendation.get('recommended_action')}."
    ).strip()

    likely_cause = classification.get("explanation") or (
        "Payment gateway or issuing-to-beneficiary bank reconciliation delay in the simulated payment flow."
    )
    if duplicate_check.get("duplicate_detected") and resolved_category != "Duplicate Payment":
        likely_cause += f" Note: {duplicate_check.get('note')}"

    final_letter = complaint_letter_res.get("letter_body", "")
    ai_mode = "rule_based_fallback"

    llm_override = _build_llm_enhancement(
        complaint_input=complaint_input,
        tx_context=merged_tx,
        verification=verification,
        classification=classification,
        duplicate_check=duplicate_check,
        evidence=evidence,
        recommendation=recommendation,
        complaint_letter=complaint_letter_res,
    )
    if llm_override.get("ai_analysis"):
        ai_analysis = llm_override["ai_analysis"]
        ai_mode = f"openai ({settings.MODEL_NAME})"
    if llm_override.get("likely_cause"):
        likely_cause = llm_override["likely_cause"]
    if llm_override.get("complaint_letter"):
        final_letter = llm_override["complaint_letter"]

    return {
        "resolved_category": resolved_category,
        "merged_transaction": merged_tx,
        "ai_analysis": ai_analysis,
        "verification_result": verification,
        "likely_cause": likely_cause,
        "evidence_summary": evidence,
        "recommended_resolution": recommendation,
        "complaint_letter": final_letter,
        "tools_used": trace_list,
        "ai_mode": ai_mode,
    }

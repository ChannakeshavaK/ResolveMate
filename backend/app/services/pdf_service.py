import io
import json
from xml.sax.saxutils import escape
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models import Dispute, ResolutionReport, Transaction


def _pdf_safe(text: str) -> str:
    """Escape XML entities and normalize INR symbol for standard ReportLab fonts."""
    if not text:
        return ""
    cleaned = str(text).replace("₹", "INR ").replace("–", "-").replace("—", "-")
    return escape(cleaned).replace("\n", "<br/>")


def generate_dispute_pdf(
    dispute: Dispute,
    report: ResolutionReport,
    transaction: Transaction | None = None,
) -> bytes:
    """Generate a cleanly formatted PDF dispute resolution report."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"ResolveMate Dispute Report - {dispute.dispute_id}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "RMTitle",
        parent=styles["Heading1"],
        fontSize=18,
        textColor=colors.HexColor("#1E293B"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "RMSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#4F46E5"),
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "RMSection",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#1E293B"),
        spaceBefore=10,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "RMBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#334155"),
        spaceAfter=6,
    )
    letter_style = ParagraphStyle(
        "RMLetter",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
        backColor=colors.HexColor("#F8FAFC"),
        borderPadding=8,
        spaceAfter=8,
    )
    disclaimer_style = ParagraphStyle(
        "RMDisclaimer",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#7C2D12"),
        backColor=colors.HexColor("#FFF7ED"),
        borderPadding=8,
    )

    story = []
    story.append(Paragraph("ResolveMate - AI Payment Dispute Resolution Report", title_style))
    story.append(
        Paragraph(
            f"Dispute ID: <b>{_pdf_safe(dispute.dispute_id)}</b> &nbsp;|&nbsp; Status: <b>{_pdf_safe(dispute.status)}</b>",
            subtitle_style,
        )
    )

    # Transaction Details Table
    story.append(Paragraph("1. Transaction Details", section_style))
    amount_val = dispute.amount or (transaction.amount if transaction else 0.0)
    tx_rows = [
        ["Transaction ID", _pdf_safe(dispute.transaction_id), "Payment Method", _pdf_safe(dispute.payment_method or "N/A")],
        ["Merchant / Receiver", _pdf_safe(dispute.merchant or "N/A"), "Amount", f"INR {amount_val:,.2f}"],
        ["Transaction Date", _pdf_safe(dispute.transaction_date or "N/A"), "Simulated Ledger Status", _pdf_safe(transaction.status if transaction else "User Submitted")],
        ["Dispute Category", _pdf_safe(dispute.category), "Created At", _pdf_safe(dispute.created_at.strftime("%Y-%m-%d %H:%M UTC"))],
    ]
    table = Table(tx_rows, colWidths=[34 * mm, 53 * mm, 38 * mm, 49 * mm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#1E293B")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 6))

    # Dispute Description
    story.append(Paragraph("2. Dispute Description", section_style))
    story.append(Paragraph(_pdf_safe(dispute.description), body_style))

    # AI Analysis & Likely Cause
    story.append(Paragraph("3. AI Analysis & Likely Cause", section_style))
    story.append(Paragraph(_pdf_safe(report.ai_analysis), body_style))
    story.append(Paragraph(f"<b>Likely Cause:</b> {_pdf_safe(report.likely_cause)}", body_style))

    # Evidence Summary
    story.append(Paragraph("4. Evidence Summary", section_style))
    try:
        ev = json.loads(report.evidence_summary)
        story.append(Paragraph(_pdf_safe(ev.get("summary_text", "")), body_style))
        facts = ev.get("observed_facts", [])
        if facts:
            facts_html = "<br/>".join(f"- {_pdf_safe(f)}" for f in facts)
            story.append(Paragraph(f"<b>Observed Facts:</b><br/>{facts_html}", body_style))
        missing = ev.get("missing_evidence_checklist", [])
        if missing:
            missing_html = "<br/>".join(f"- {_pdf_safe(m)}" for m in missing)
            story.append(Paragraph(f"<b>Recommended Supporting Documents:</b><br/>{missing_html}", body_style))
    except Exception:
        story.append(Paragraph(_pdf_safe(report.evidence_summary), body_style))

    # Recommended Resolution
    story.append(Paragraph("5. Recommended Resolution", section_style))
    try:
        rec = json.loads(report.recommended_resolution)
        story.append(
            Paragraph(
                f"<b>Action:</b> {_pdf_safe(rec.get('recommended_action', ''))} "
                f"(Priority: {_pdf_safe(rec.get('priority', 'Medium'))})<br/>"
                f"<b>Expected Timeline:</b> {_pdf_safe(rec.get('expected_timeline', ''))}<br/>"
                f"{_pdf_safe(rec.get('explanation', ''))}",
                body_style,
            )
        )
        steps = rec.get("step_by_step_plan", [])
        if steps:
            steps_html = "<br/>".join(f"{i}. {_pdf_safe(s)}" for i, s in enumerate(steps, 1))
            story.append(Paragraph(f"<b>Next Steps:</b><br/>{steps_html}", body_style))
    except Exception:
        story.append(Paragraph(_pdf_safe(report.recommended_resolution), body_style))

    # Generated Complaint Letter
    story.append(Paragraph("6. Generated Complaint Letter", section_style))
    story.append(Paragraph(_pdf_safe(report.complaint_letter), letter_style))
    story.append(Spacer(1, 8))

    # Disclaimer
    story.append(
        Paragraph(
            "<b>Disclaimer:</b> This report is an AI-generated recommendation created by ResolveMate using simulated "
            "transaction records for academic demonstration. ResolveMate does not connect to real bank APIs, does not "
            "verify live financial transactions, and does not submit complaints automatically. The final dispute decision "
            "belongs solely to your payment provider or bank.",
            disclaimer_style,
        )
    )

    doc.build(story)
    return buffer.getvalue()

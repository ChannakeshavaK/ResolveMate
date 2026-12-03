# ResolveMate – An MCP-Powered AI Agent for Digital Payment Dispute Resolution

**ResolveMate** is a college-level full-stack AI + FinTech demonstration application that helps users investigate and resolve simulated digital payment disputes (UPI failures, money deducted but not received, duplicate payments, pending settlements, missing refunds, and unauthorized transactions) using a real **Model Context Protocol (MCP)** server and an AI agent workflow.

> **Academic Demo Notice:** All transactions, verification checks, and dispute statuses in ResolveMate are **simulated** using local SQLite demo data. The app does **not** connect to real banks, NPCI/UPI rails, or live payment gateways, and never asks for card numbers, UPI PINs, CVVs, or OTPs.

---

## 1. Problem Statement

When a digital payment goes wrong—such as money getting debited on a failed UPI payment, an accidental duplicate charge, or a delayed refund—everyday users struggle to:
- Understand whether the payment succeeded, failed, or is stuck in settlement.
- Check if a duplicate debit occurred.
- Gather the right proof (UTR/RRN, bank alert, merchant receipt).
- Write a clear, formal grievance letter to their bank or payment app.

---

## 2. Objectives

1. Simplify digital payment dispute diagnosis using an interactive SaaS web dashboard.
2. Demonstrate how an AI agent uses **Model Context Protocol (MCP)** tools to interact with external data sources (our simulated SQLite transaction ledger) instead of guessing.
3. Work reliably both **with** an OpenAI-compatible API key and **without** an API key (via a built-in rule-based fallback AI engine).
4. Generate a structured resolution report, evidence checklist, formal complaint letter, and downloadable PDF report.

---

## 3. Features

- **Modern Fintech Landing Page:** Explains ResolveMate, the 3-step workflow, and MCP architecture.
- **Interactive Dashboard:** KPIs (Total, Resolved, Pending disputes, Avg. resolution time), Recharts status bar chart, recent disputes, recent transactions, and live MCP activity feed.
- **Transaction History (INR):** 12 realistic fictional Indian transactions across UPI, Debit Card, Credit Card, Net Banking, and Wallet with one-click *Create Dispute* pre-fill.
- **New Dispute Submission & AI Agent Execution:** Multi-step MCP tool-calling progress indicator leading to a complete AI Dispute Resolution Report.
- **AI Dispute Resolution Report:** Displays Dispute ID, transaction details, simulated verification result, likely cause, recommended resolution steps, evidence summary, generated complaint letter (copyable), live **AI Agent Activity** (MCP trace), and **PDF Report Download**.
- **My Disputes Tracker:** Search and filter submitted disputes (`Submitted`, `Under Review`, `Resolved`, `Rejected`) and update demo statuses.
- **AI Assistant Chatbot:** Answers digital payment dispute questions and looks up simulated Dispute/Transaction IDs from SQLite.
- **Settings & MCP Inspector:** Shows active AI engine mode, live registered MCP tools discovered via MCP stdio protocol, and an MCP execution audit log.

---

## 4. Technology Stack

- **Frontend:** React.js (Vite), JavaScript, Tailwind CSS v4, Lucide React icons, Recharts
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, ReportLab (PDF generation)
- **MCP Integration:** Official Python `mcp` SDK (`MCPServer` over `stdio` transport + `ClientSession`)
- **AI Agent:** Tool-calling workflow with optional OpenAI-compatible LLM integration + built-in rule-based fallback engine
- **Database:** SQLite + SQLAlchemy

---

## 5. System Architecture

```
+-------------------------------------------------------------+
|               React + Vite Frontend (Port 5173)             |
|  Landing | Dashboard | New Dispute | Report | Chat | Tools  |
+------------------------------+------------------------------+
                               | REST API (/api/*)
                               v
+-------------------------------------------------------------+
|                FastAPI Backend (Port 8000)                  |
|  Routes -> Resolution Service -> AI Dispute Agent           |
|                                      |                      |
|                         MCP ClientSession (stdio JSON-RPC)  |
|                                      v                      |
|                   Python MCP Server (mcp_server/server.py)  |
|                   [7 Payment Dispute Tools]                 |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|             SQLite Database (backend/resolvemate.db)        |
|   transactions | disputes | resolution_reports | mcp_logs   |
+-------------------------------------------------------------+
```

---

## 6. Understanding MCP (For College Presentation)

**What is MCP (Model Context Protocol)?**
Think of **MCP** like a **universal USB-C port for AI applications**.

Normally, if an AI needs to check a database or call a utility function, developers hardcode custom API glue code for each model. With **MCP**:
- An **MCP Server** (`backend/mcp_server/server.py`) exposes standard **Tools** with clear names, descriptions, and input/output schemas.
- An **MCP Client** (`backend/app/agent/mcp_client.py`) inside our FastAPI backend connects to that server using the official Model Context Protocol (`stdio` JSON-RPC), discovers the available tools (`list_tools`), and invokes them (`call_tool`) step by step.

### The 7 MCP Tools in ResolveMate

1. `get_transaction_details` — Searches the simulated SQLite ledger for amount, date, merchant, payment method, and status.
2. `verify_transaction_status` — Verifies whether the simulated transaction is `Successful`, `Failed`, `Pending`, or `Refunded`.
3. `classify_dispute` — Identifies the dispute category and explains why based on the complaint text and transaction context.
4. `check_duplicate_transaction` — Checks if another transaction exists with the same merchant, amount, and date.
5. `generate_evidence_summary` — Compiles observed transaction facts and lists missing customer proof to attach.
6. `recommend_resolution` — Suggests the next resolution action, priority, expected timeline, and step-by-step plan.
7. `generate_complaint_letter` — Drafts a formal complaint letter ready to copy and submit to the payment provider.

---

## 7. AI Agent Workflow (10 Steps)

1. Backend receives the dispute form submission.
2. Agent calls MCP tool `get_transaction_details`.
3. Agent calls MCP tool `verify_transaction_status`.
4. Agent calls MCP tool `classify_dispute`.
5. Agent calls MCP tool `check_duplicate_transaction`.
6. Agent calls MCP tool `generate_evidence_summary`.
7. Agent calls MCP tool `recommend_resolution`.
8. Agent calls MCP tool `generate_complaint_letter`.
9. Backend saves the Dispute, Resolution Report, and MCP Activity Logs into SQLite.
10. Frontend displays the full report and the step-by-step **AI Agent Activity** trace.

---

## 8. Database Schema (`backend/resolvemate.db`)

SQLite is created and seeded automatically on backend startup with **12 fictional Indian transactions** and **5 sample disputes**:
- `transactions`: `id`, `transaction_id`, `merchant`, `amount`, `payment_method`, `transaction_date`, `status`, `upi_ref`, `notes`
- `disputes`: `id`, `dispute_id`, `transaction_id`, `merchant`, `amount`, `payment_method`, `transaction_date`, `category`, `description`, `status`, `created_at`
- `resolution_reports`: `id`, `dispute_id`, `ai_analysis`, `verification_result`, `likely_cause`, `evidence_summary`, `recommended_resolution`, `complaint_letter`, `tools_used`, `created_at`
- `mcp_activity_logs`: `id`, `dispute_id`, `tool_name`, `summary`, `status`, `duration_ms`, `created_at`

---

## 9. Installation & How to Run

### Prerequisites
- Python 3.10+ (tested on Python 3.14)
- Node.js 18+ and npm

### Quick Start (Windows)
Double-click **`run.bat`** in the project root, or run the servers manually in VS Code:

#### Terminal 1 — Backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### Terminal 2 — Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 10. Configuring an Optional AI API Key

ResolveMate works **out of the box with no API key** using its rule-based fallback engine.

To optionally enable an OpenAI-compatible LLM:
1. Copy `backend/.env.example` to `backend/.env`.
2. Add your key:
   ```env
   OPENAI_API_KEY=sk-your-key-here
   MODEL_NAME=gpt-4o-mini
   ```
3. Restart the backend. The **Settings** page will display the active AI engine mode without exposing your key.

---

## 11. How to Demonstrate This Project to Faculty

1. Start at the **Landing Page** (`http://localhost:5173`) to explain the problem and MCP architecture.
2. Click **Explore Demo** to show the populated **Dashboard** (KPIs, Recharts chart, recent transactions, MCP activity).
3. Open **Transaction History**, point out the Indian payment statuses (`Failed`, `Pending`, `Refunded`, duplicate `TXN20261106`), and click **Create Dispute** on `TXN20261106` (or `TXN20261102`).
4. Click **Resolve with AI** and show the animated 7-tool MCP pipeline.
5. On the **AI Dispute Resolution Report**, highlight:
   - The **AI Agent Activity** panel showing all 7 real MCP tool calls and execution times.
   - The **Duplicate Detection** & **Simulated Verification** result.
   - **Copy Complaint** and **Download Report (PDF)**.
6. Open **My Disputes** to verify the new dispute is saved in SQLite, then test the **AI Assistant** and **Settings → Registered MCP Server Tools**.

---

## 12. Future Enhancements

- Multi-language complaint letter generation (Hindi, Kannada, Tamil, etc.).
- OCR upload for UPI/bank statement screenshots (extracted locally with privacy redaction).
- Role-based merchant & bank analyst simulation portal.
- Automated email draft export (`.eml` download) for user review.

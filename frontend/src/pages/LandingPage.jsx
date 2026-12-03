import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  FileText,
  Layers,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Logo from '../components/Logo';

const FEATURES = [
  {
    icon: SearchCheck,
    title: 'Automated Transaction Lookup',
    desc: 'Retrieves simulated UPI, card, wallet, and net banking transaction records to verify payment status instantly.',
  },
  {
    icon: Sparkles,
    title: 'Smart Dispute Classification',
    desc: 'Identifies whether your issue is a failed payment, duplicate debit, pending settlement, or missing refund.',
  },
  {
    icon: Layers,
    title: 'Duplicate Payment Detection',
    desc: 'Cross-checks merchant, amount, and date across transaction logs to flag accidental double charges.',
  },
  {
    icon: FileText,
    title: 'Evidence & Complaint Generator',
    desc: 'Compiles an evidence checklist and drafts a formal grievance letter ready to copy or export as PDF.',
  },
  {
    icon: Cpu,
    title: 'Real MCP Tool Workflow',
    desc: 'Powered by the official Python Model Context Protocol SDK—watch each tool call execute transparently.',
  },
  {
    icon: Bot,
    title: 'Works With or Without API Key',
    desc: 'Supports OpenAI-compatible LLMs and includes a full rule-based AI engine so the demo always runs offline or free.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Select or Enter Transaction',
    desc: 'Pick a simulated transaction from Transaction History or enter your own payment details and problem description.',
  },
  {
    step: '02',
    title: 'AI Agent Invokes MCP Tools',
    desc: 'ResolveMate connects to the Python MCP Server to look up the ledger, verify status, check duplicates, and classify the dispute.',
  },
  {
    step: '03',
    title: 'Review Report & Export PDF',
    desc: 'Get a complete resolution plan, evidence checklist, and ready-to-submit complaint letter you can copy or download as a PDF.',
  },
];

const MCP_TOOLS_OVERVIEW = [
  'get_transaction_details',
  'verify_transaction_status',
  'classify_dispute',
  'check_duplicate_transaction',
  'generate_evidence_summary',
  'recommend_resolution',
  'generate_complaint_letter',
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-indigo-600">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-indigo-600">
              How It Works
            </a>
            <a href="#mcp-tech" className="transition hover:text-indigo-600">
              MCP Technology
            </a>
            <Link to="/dashboard" className="transition hover:text-indigo-600">
              Dashboard
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="hidden rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              Explore Demo
            </Link>
            <Link
              to="/new-dispute"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-slate-50/70 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                <Cpu className="h-3.5 w-3.5" />
                MCP-Powered AI Agent • Simulated Fintech Demo
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                Resolve Your Digital Payment Disputes with AI
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-slate-600">
                ResolveMate turns confusing failed UPI transfers, duplicate debits, and missing
                refunds into structured, actionable dispute reports. Describe your issue and watch
                our AI agent verify simulated ledger records through live Model Context Protocol
                (MCP) tools.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/new-dispute"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
                >
                  Explore Demo
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />7 Real Python MCP Tools
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  INR Demo Ledger & PDF Export
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  No Real Banking Data Required
                </span>
              </div>
            </div>

            {/* Clean Preview Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Live AI Agent Trace
                  </p>
                  <p className="mt-0.5 text-base font-bold text-slate-900">
                    Dispute #DSP-2026-1003 • ₹799.00
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20">
                  Duplicate Payment
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  {
                    tool: 'get_transaction_details',
                    msg: 'Matched Airtel Prepaid Recharge (₹799.00 via UPI)',
                  },
                  {
                    tool: 'verify_transaction_status',
                    msg: 'Simulated status verified: Successful',
                  },
                  {
                    tool: 'check_duplicate_transaction',
                    msg: 'Flagged TXN20261105 with identical merchant, amount & date',
                  },
                  {
                    tool: 'recommend_resolution',
                    msg: 'Recommended: Request Duplicate Charge Reversal (3–5 days)',
                  },
                  {
                    tool: 'generate_complaint_letter',
                    msg: 'Formal grievance letter & PDF report ready',
                  },
                ].map((item) => (
                  <div
                    key={item.tool}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-indigo-700">
                        {item.tool}()
                      </p>
                      <p className="text-xs text-slate-600">{item.msg}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Key Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Built to simplify every step of payment dispute resolution
            </h2>
            <p className="mt-3 text-slate-600">
              Instead of guessing what went wrong or writing bank emails from scratch, ResolveMate
              automates investigation and documentation in seconds.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="border-y border-slate-200/80 bg-slate-50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              From payment issue to ready-to-submit report in 3 steps
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MCP Technology Explanation */}
      <section id="mcp-tech" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 rounded-3xl border border-slate-200 bg-slate-900 p-8 text-white sm:p-12 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300">
                <Wrench className="h-3.5 w-3.5" />
                Model Context Protocol (MCP)
              </div>
              <h2 className="mt-4 text-3xl font-bold tracking-tight">
                What is MCP and why does ResolveMate use it?
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Think of <strong className="text-white">MCP (Model Context Protocol)</strong> as a
                universal USB-C port for AI agents. Instead of hardcoding database queries inside
                prompts, our FastAPI backend connects to a dedicated Python MCP Server over standard
                JSON-RPC (<code className="text-indigo-300">stdio</code>) and discovers & calls
                well-defined payment dispute tools.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                This clean separation lets the AI agent inspect simulated transaction records, verify
                status, detect duplicates, compile evidence, and draft complaint letters reliably.
              </p>
              <div className="mt-6">
                <Link
                  to="/settings"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
                >
                  Inspect Live MCP Tools
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-700 bg-slate-800/70 p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                7 Exposed MCP Server Tools
              </p>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {MCP_TOOLS_OVERVIEW.map((tool, i) => (
                  <div
                    key={tool}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-[11px] font-bold">
                      {i + 1}
                    </span>
                    <span className="truncate font-mono text-xs text-slate-200">{tool}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <Logo />
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              College Project Demo — Uses simulated Indian payment data. Not affiliated with any
              bank or NPCI.
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-sm font-medium text-slate-600">
            <Link to="/dashboard" className="hover:text-indigo-600">
              Dashboard
            </Link>
            <Link to="/new-dispute" className="hover:text-indigo-600">
              New Dispute
            </Link>
            <Link to="/transactions" className="hover:text-indigo-600">
              Transactions
            </Link>
            <Link to="/assistant" className="hover:text-indigo-600">
              AI Assistant
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

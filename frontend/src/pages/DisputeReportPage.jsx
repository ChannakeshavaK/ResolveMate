import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Cpu,
  Download,
  Eye,
  FileText,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { api, formatDateTime, formatINR } from '../services/api';

function safeParseJSON(str, fallback = {}) {
  if (!str) return fallback;
  if (typeof str === 'object') return str;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

export default function DisputeReportPage() {
  const { disputeId } = useParams();
  const location = useLocation();
  const evidenceRef = useRef(null);

  const [detail, setDetail] = useState(location.state?.freshResult || null);
  const [loading, setLoading] = useState(!location.state?.freshResult);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [evidenceModalOpen, setEvidenceModalOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDisputeDetail(disputeId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Dispute not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [disputeId]);

  const handleCopyComplaint = async () => {
    const letter = detail?.report?.complaint_letter;
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback copy method
      const ta = document.createElement('textarea');
      ta.value = letter;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleViewEvidence = () => {
    setEvidenceModalOpen(true);
    evidenceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleStatusChange = async (e) => {
    const nextStatus = e.target.value;
    setUpdatingStatus(true);
    try {
      const updated = await api.updateDisputeStatus(detail.dispute.dispute_id, nextStatus);
      setDetail((prev) => ({ ...prev, dispute: updated }));
    } catch {
      // ignore
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <p className="font-semibold">Unable to load dispute report</p>
        <p className="mt-1 text-sm">{error || 'Missing dispute record.'}</p>
        <Link
          to="/dashboard"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const { dispute, transaction, report, disclaimer } = detail;
  const verification = safeParseJSON(report?.verification_result);
  const evidence = safeParseJSON(report?.evidence_summary);
  const recommendation = safeParseJSON(report?.recommended_resolution);
  const toolsUsed = report?.tools_used || [];

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700">
              {dispute.dispute_id}
            </span>
            <StatusBadge status={dispute.status} />
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {dispute.category}
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            AI Dispute Resolution Report — {dispute.merchant}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Created {formatDateTime(dispute.created_at)} • Transaction ID: {dispute.transaction_id}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={api.getDisputePdfUrl(dispute.dispute_id)}
            download
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Download className="h-3.5 w-3.5" />
            Download Report
          </a>
          <button
            type="button"
            onClick={handleCopyComplaint}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Complaint
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleViewEvidence}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            View Evidence
          </button>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </div>
      </div>

      {/* Disclaimer Alert */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>{disclaimer}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Report Column */}
        <div className="space-y-6 lg:col-span-2">
          {/* 1, 2, 3, 10: Transaction Details & Current Status */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Transaction Details & Status
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Demo Status:</span>
                <select
                  value={dispute.status}
                  disabled={updatingStatus}
                  onChange={handleStatusChange}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Submitted">Submitted</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Transaction ID</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  {dispute.transaction_id}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Amount</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatINR(dispute.amount)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Payment Method</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {dispute.payment_method}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Merchant / Receiver</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{dispute.merchant}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Transaction Date</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {dispute.transaction_date}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Dispute Category</p>
                <p className="mt-0.5 text-sm font-semibold text-indigo-700">{dispute.category}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                User Complaint Description
              </p>
              <p className="mt-1 text-sm text-slate-700">{dispute.description}</p>
            </div>
          </div>

          {/* 4, 5, 6: AI Analysis, Verification Result, Likely Cause */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-semibold text-slate-900">
                AI Analysis & Simulated Verification
              </h3>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                AI Analysis
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{report?.ai_analysis}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Transaction Verification Result
                  </p>
                  <StatusBadge status={verification.status || transaction?.status || 'Unverified'} />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {verification.settlement_note ||
                    'Verified against local simulated demo ledger.'}
                </p>
                <p className="mt-2 text-[11px] font-medium text-amber-700">
                  {verification.simulation_disclaimer || 'Simulated verification only.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Likely Cause of the Problem
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {report?.likely_cause}
                </p>
              </div>
            </div>
          </div>

          {/* 7: Recommended Resolution */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-semibold text-slate-900">Recommended Resolution</h3>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
                Priority: {recommendation.priority || 'Medium'}
              </span>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
              <p className="text-sm font-bold text-slate-900">
                {recommendation.recommended_action}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                <strong>Expected Timeline:</strong> {recommendation.expected_timeline}
              </p>
              <p className="mt-2 text-sm text-slate-700">{recommendation.explanation}</p>
            </div>

            {Array.isArray(recommendation.step_by_step_plan) && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recommended Action Steps
                </p>
                {recommendation.step_by_step_plan.map((step, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 8: Evidence Summary */}
          <div
            ref={evidenceRef}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-semibold text-slate-900">Evidence Summary</h3>
              </div>
              {evidence.readiness_score && (
                <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-700">
                  {evidence.readiness_score}
                </span>
              )}
            </div>

            <p className="mt-3 text-sm text-slate-700">{evidence.summary_text}</p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Observed Facts
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {(evidence.observed_facts || []).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Documents to Attach
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {(evidence.missing_evidence_checklist || []).map((m, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* 9: Generated Complaint Letter */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  Generated Complaint Letter
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCopyComplaint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Letter'}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Review and fill in your contact placeholders before submitting independently to your
              payment provider.
            </p>
            <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-800">
              {report?.complaint_letter}
            </pre>
          </div>
        </div>

        {/* Right Column: AI Agent Activity (MCP Tool Calls) */}
        <div className="space-y-6">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-semibold text-slate-900">AI Agent Activity</h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              MCP tools executed by the backend AI agent to build this resolution report:
            </p>

            <div className="mt-5 space-y-3">
              {toolsUsed.map((tool, index) => (
                <div
                  key={`${tool.tool_name}-${index}`}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {tool.label}
                      </span>
                    </div>
                    <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-200">
                      {tool.duration_ms}ms
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] font-medium text-indigo-700">
                    MCP: {tool.tool_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{tool.output_summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Evidence Modal */}
      {evidenceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Evidence Package — {dispute.dispute_id}
              </h3>
              <button
                type="button"
                onClick={() => setEvidenceModalOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-700">{evidence.summary_text}</p>
            <div className="mt-4 space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Observed Facts
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {(evidence.observed_facts || []).map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Missing Supporting Documents Checklist
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  {(evidence.missing_evidence_checklist || []).map((m, i) => (
                    <li key={i}>• {m}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setEvidenceModalOpen(false)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

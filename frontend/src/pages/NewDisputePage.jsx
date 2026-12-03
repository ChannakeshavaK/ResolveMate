import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Cpu, Loader2, ShieldAlert, Sparkles } from 'lucide-react';
import DemoBanner from '../components/DemoBanner';
import { api, formatINR } from '../services/api';

const PAYMENT_METHODS = ['UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Wallet'];

const DISPUTE_CATEGORIES = [
  'Failed Transaction',
  'Money Deducted but Not Received',
  'Duplicate Payment',
  'Unauthorized Transaction',
  'Incorrect Amount',
  'Refund Not Received',
  'Other',
];

const AGENT_PIPELINE_STEPS = [
  { tool: 'get_transaction_details', label: 'Retrieving simulated transaction details' },
  { tool: 'verify_transaction_status', label: 'Verifying payment settlement status' },
  { tool: 'classify_dispute', label: 'Classifying dispute type & root signals' },
  { tool: 'check_duplicate_transaction', label: 'Scanning ledger for duplicate debits' },
  { tool: 'generate_evidence_summary', label: 'Compiling structured evidence checklist' },
  { tool: 'recommend_resolution', label: 'Formulating recommended resolution steps' },
  { tool: 'generate_complaint_letter', label: 'Drafting formal complaint letter' },
];

export default function NewDisputePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState({
    transaction_id: '',
    payment_method: 'UPI',
    amount: '',
    transaction_date: new Date().toISOString().slice(0, 10),
    merchant: '',
    category: 'Money Deducted but Not Received',
    description: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getTransactions()
      .then((list) => {
        setTransactions(list);
        const prefillId = searchParams.get('tx');
        if (prefillId) {
          const match = list.find(
            (t) => t.transaction_id.toLowerCase() === prefillId.toLowerCase()
          );
          if (match) {
            applyTransaction(match);
          } else {
            setForm((prev) => ({ ...prev, transaction_id: prefillId }));
          }
        }
      })
      .catch(() => {});
  }, [searchParams]);

  const applyTransaction = (tx) => {
    let defaultCat = 'Money Deducted but Not Received';
    if (tx.status === 'Failed') defaultCat = 'Failed Transaction';
    else if (tx.status === 'Refunded') defaultCat = 'Refund Not Received';

    setForm((prev) => ({
      ...prev,
      transaction_id: tx.transaction_id,
      payment_method: tx.payment_method,
      amount: String(tx.amount),
      transaction_date: tx.transaction_date,
      merchant: tx.merchant,
      category: defaultCat,
    }));
  };

  const handleQuickSelect = (e) => {
    const txId = e.target.value;
    if (!txId) return;
    const match = transactions.find((t) => t.transaction_id === txId);
    if (match) applyTransaction(match);
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.transaction_id.trim() || !form.merchant.trim() || !form.amount || !form.description.trim()) {
      setError('Please fill in all required transaction and problem description fields.');
      return;
    }

    setSubmitting(true);
    setActiveStepIdx(0);

    const interval = setInterval(() => {
      setActiveStepIdx((prev) =>
        prev < AGENT_PIPELINE_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 350);

    try {
      const result = await api.resolveDispute({
        transaction_id: form.transaction_id.trim(),
        payment_method: form.payment_method,
        amount: parseFloat(form.amount),
        transaction_date: form.transaction_date,
        merchant: form.merchant.trim(),
        category: form.category,
        description: form.description.trim(),
      });
      clearInterval(interval);
      setActiveStepIdx(AGENT_PIPELINE_STEPS.length);
      navigate(`/disputes/${result.dispute.dispute_id}`, { state: { freshResult: result } });
    } catch (err) {
      clearInterval(interval);
      setError(err.message || 'Failed to resolve dispute with AI agent.');
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Form Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Submit a Payment Dispute</h2>
              <p className="mt-1 text-xs text-slate-500">
                Select a simulated demo transaction or enter custom details for the AI agent to
                investigate.
              </p>
            </div>

            <div className="sm:w-64">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick-Fill Demo Transaction
              </label>
              <select
                onChange={handleQuickSelect}
                value={
                  transactions.some((t) => t.transaction_id === form.transaction_id)
                    ? form.transaction_id
                    : ''
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                <option value="">-- Pick a demo transaction --</option>
                {transactions.map((t) => (
                  <option key={t.transaction_id} value={t.transaction_id}>
                    {t.transaction_id} • {t.merchant} ({formatINR(t.amount)}) [{t.status}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Transaction ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. TXN20261102"
                  value={form.transaction_id}
                  onChange={handleChange('transaction_id')}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Payment Method *
                </label>
                <select
                  value={form.payment_method}
                  onChange={handleChange('payment_method')}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Transaction Amount (INR ₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  placeholder="e.g. 1280.00"
                  value={form.amount}
                  onChange={handleChange('amount')}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Transaction Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.transaction_date}
                  onChange={handleChange('transaction_date')}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Merchant or Receiver Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Zomato Foods"
                  value={form.merchant}
                  onChange={handleChange('merchant')}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Dispute Category *
                </label>
                <select
                  value={form.category}
                  onChange={handleChange('category')}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                >
                  {DISPUTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Description of the Problem *
              </label>
              <textarea
                rows={4}
                required
                placeholder="Describe what happened (e.g., ₹1,280 was debited via UPI, but the merchant app showed Payment Failed and no order was confirmed)..."
                value={form.description}
                onChange={handleChange('description')}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
              />
              <p className="mt-1.5 text-[11px] text-slate-400">
                Do not enter real card numbers, UPI PINs, CVVs, or OTPs.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI Agent Running MCP Tools...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Resolve with AI
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Live MCP Pipeline Progress Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-900">AI Agent MCP Workflow</h3>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
            When you click <strong>Resolve with AI</strong>, our agent spawns the Python MCP Server
            and invokes all 7 diagnostic tools sequentially:
          </p>

          <div className="mt-5 space-y-3">
            {AGENT_PIPELINE_STEPS.map((step, idx) => {
              const isDone = submitting && activeStepIdx > idx;
              const isCurrent = submitting && activeStepIdx === idx;
              return (
                <div
                  key={step.tool}
                  className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                    isCurrent
                      ? 'border-indigo-300 bg-indigo-50/70'
                      : isDone
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-slate-100 bg-slate-50/60'
                  }`}
                >
                  {isCurrent ? (
                    <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-indigo-600" />
                  ) : isDone ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
                      {idx + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-semibold text-slate-800">
                      {step.tool}
                    </p>
                    <p className="text-[11px] text-slate-500">{step.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

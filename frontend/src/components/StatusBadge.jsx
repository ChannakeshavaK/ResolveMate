const STYLES = {
  // Dispute statuses
  Submitted: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  'Under Review': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Transaction statuses
  Successful: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Failed: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Refunded: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
};

export default function StatusBadge({ status }) {
  const badgeClass =
    STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status || 'Unknown'}
    </span>
  );
}

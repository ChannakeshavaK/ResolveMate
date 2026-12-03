import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, PlusCircle, Search } from 'lucide-react';
import DemoBanner from '../components/DemoBanner';
import StatusBadge from '../components/StatusBadge';
import { api, formatDateTime, formatINR } from '../services/api';

const STATUS_OPTIONS = ['All', 'Submitted', 'Under Review', 'Resolved', 'Rejected'];
const CATEGORY_OPTIONS = [
  'All',
  'Failed Transaction',
  'Money Deducted but Not Received',
  'Duplicate Payment',
  'Unauthorized Transaction',
  'Incorrect Amount',
  'Refund Not Received',
  'Other',
];

export default function MyDisputesPage() {
  const navigate = useNavigate();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getDisputes({ status: statusFilter, category: categoryFilter, search })
      .then((data) => {
        if (active) setDisputes(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, categoryFilter, search]);

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">My Payment Disputes</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Click any dispute row to open its full AI resolution report, MCP tool trace, and PDF
              export.
            </p>
          </div>
          <Link
            to="/new-dispute"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            New Dispute
          </Link>
        </div>

        {/* Search & Filter Bar */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Dispute ID, TXN ID, merchant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                Category: {c}
              </option>
            ))}
          </select>
        </div>

        {/* Disputes Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Dispute ID</th>
                <th className="py-3 pr-4">Transaction ID</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Dispute Type</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                    Loading disputes...
                  </td>
                </tr>
              ) : disputes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    No matching disputes found. Try adjusting your filters or create a new dispute.
                  </td>
                </tr>
              ) : (
                disputes.map((d) => (
                  <tr
                    key={d.dispute_id}
                    onClick={() => navigate(`/disputes/${d.dispute_id}`)}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="py-3.5 pr-4 font-mono text-xs font-bold text-indigo-700">
                      {d.dispute_id}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-mono text-xs font-medium text-slate-900">
                        {d.transaction_id}
                      </p>
                      <p className="text-xs text-slate-500">{d.merchant}</p>
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-slate-900">
                      {formatINR(d.amount)}
                    </td>
                    <td className="py-3.5 pr-4 text-xs font-medium text-slate-700">
                      {d.category}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-500">
                      {formatDateTime(d.created_at)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        to={`/disputes/${d.dispute_id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Report
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search } from 'lucide-react';
import DemoBanner from '../components/DemoBanner';
import StatusBadge from '../components/StatusBadge';
import { api, formatINR } from '../services/api';

const STATUS_OPTIONS = ['All', 'Successful', 'Failed', 'Pending', 'Refunded'];
const METHOD_OPTIONS = ['All', 'UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Wallet'];

export default function TransactionHistoryPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getTransactions({
        status: statusFilter,
        payment_method: methodFilter,
        search,
      })
      .then((data) => {
        if (active) setTransactions(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, methodFilter, search]);

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Simulated Transaction History
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select any simulated Indian digital payment record below to pre-fill and run the AI
              dispute resolution agent.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {transactions.length} Records
          </span>
        </div>

        {/* Filters */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search TXN ID or merchant..."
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
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            {METHOD_OPTIONS.map((m) => (
              <option key={m} value={m}>
                Method: {m}
              </option>
            ))}
          </select>
        </div>

        {/* Transactions Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 pr-4">Transaction ID</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Merchant</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Payment Method</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                    Loading simulated transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.transaction_id} className="transition hover:bg-slate-50">
                    <td className="py-3.5 pr-4">
                      <p className="font-mono text-xs font-bold text-slate-900">
                        {tx.transaction_id}
                      </p>
                      {tx.upi_ref && (
                        <p className="font-mono text-[11px] text-slate-400">
                          Ref: {tx.upi_ref}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-600">{tx.transaction_date}</td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-slate-900">{tx.merchant}</p>
                      {tx.notes && (
                        <p className="text-[11px] text-slate-400">{tx.notes}</p>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 font-semibold text-slate-900">
                      {formatINR(tx.amount)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {tx.payment_method}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        to={`/new-dispute?tx=${encodeURIComponent(tx.transaction_id)}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Create Dispute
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

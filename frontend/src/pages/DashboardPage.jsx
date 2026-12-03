import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Cpu,
  FileWarning,
  PlusCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DemoBanner from '../components/DemoBanner';
import StatusBadge from '../components/StatusBadge';
import { api, formatDateTime, formatINR } from '../services/api';

const BAR_COLORS = {
  Submitted: '#2563eb',
  'Under Review': '#d97706',
  Resolved: '#059669',
  Rejected: '#e11d48',
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getDashboardStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load dashboard data');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white border border-slate-200" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <p className="font-semibold">Unable to connect to ResolveMate Backend</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  const { kpis, status_chart, recent_disputes, recent_transactions, recent_mcp_activity } = stats;

  const kpiCards = [
    {
      label: 'Total Disputes',
      value: kpis.total_disputes,
      sub: `${formatINR(kpis.total_disputed_amount)} disputed value`,
      icon: FileWarning,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Resolved Disputes',
      value: kpis.resolved_disputes,
      sub: 'Completed simulated resolutions',
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending Disputes',
      value: kpis.pending_disputes,
      sub: 'Submitted & under review',
      icon: AlertCircle,
      iconBg: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Avg. Resolution Time',
      value: kpis.avg_resolution_time,
      sub: 'Simulated turnaround benchmark',
      icon: Clock,
      iconBg: 'bg-blue-50 text-blue-600',
    },
  ];

  return (
    <div className="space-y-6">
      <DemoBanner />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map(({ label, value, sub, icon: Icon, iconBg }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {label}
              </span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{sub}</p>
          </div>
        ))}
      </div>

      {/* Chart & Recent MCP Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Dispute Status Overview</h2>
              <p className="text-xs text-slate-500">
                Distribution of submitted, under-review, resolved, and rejected disputes
              </p>
            </div>
            <Link
              to="/disputes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View All
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={status_chart} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="status"
                  tick={{ fill: '#475569', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {status_chart.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={BAR_COLORS[entry.status] || '#4f46e5'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* MCP Activity Feed */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Recent MCP Activity</h2>
            </div>
            <Link
              to="/settings"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Tools
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {recent_mcp_activity.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-indigo-700">
                    {log.tool_name}
                  </span>
                  <span className="text-[11px] text-slate-400">{log.duration_ms}ms</span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{log.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Disputes & Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Disputes */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">Recent Dispute Activity</h2>
            </div>
            <Link
              to="/disputes"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage Disputes
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {recent_disputes.map((d) => (
              <Link
                key={d.dispute_id}
                to={`/disputes/${d.dispute_id}`}
                className="flex items-center justify-between gap-3 py-3 transition hover:bg-slate-50/80 rounded-lg px-2 -mx-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{d.dispute_id}</span>
                    <span className="text-xs text-slate-400">• {d.transaction_id}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {d.merchant} • {d.category} • {formatDateTime(d.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-semibold text-slate-900">
                    {formatINR(d.amount)}
                  </span>
                  <StatusBadge status={d.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Transactions</h2>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Full History
            </Link>
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {recent_transactions.map((tx) => (
              <div
                key={tx.transaction_id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {tx.merchant}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {tx.payment_method}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {tx.transaction_id} • {tx.transaction_date}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">{formatINR(tx.amount)}</p>
                    <StatusBadge status={tx.status} />
                  </div>
                  <Link
                    to={`/new-dispute?tx=${encodeURIComponent(tx.transaction_id)}`}
                    title="Dispute this transaction"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    <PlusCircle className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

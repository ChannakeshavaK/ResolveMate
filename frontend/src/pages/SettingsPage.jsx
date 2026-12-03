import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Database, KeyRound, RefreshCw, Server } from 'lucide-react';
import DemoBanner from '../components/DemoBanner';
import { api, formatDateTime } from '../services/api';

export default function SettingsPage() {
  const [status, setStatus] = useState(null);
  const [mcpTools, setMcpTools] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, t, a] = await Promise.all([
        api.getSettingsStatus(),
        api.getMcpTools(),
        api.getMcpActivity(15),
      ]);
      setStatus(s);
      setMcpTools(t);
      setActivities(a.activities || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className="space-y-6">
      <DemoBanner />

      {/* System Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <KeyRound className="h-4 w-4 text-indigo-600" />
            AI Agent Engine
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">
            {status?.ai_mode || 'Loading...'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Configure <code className="font-mono text-indigo-700">OPENAI_API_KEY</code> in{' '}
            <code className="font-mono">backend/.env</code> to enable LLM mode. Leave blank for free
            rule-based operation.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Server className="h-4 w-4 text-emerald-600" />
            MCP Server Status
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <CheckCircle2
              className={`h-4 w-4 ${
                mcpTools?.connected ? 'text-emerald-600' : 'text-amber-500'
              }`}
            />
            {mcpTools?.connected
              ? `Connected (${mcpTools.tool_count} Tools)`
              : 'Checking MCP Server...'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Transport: {status?.mcp_transport || 'Official Python MCP SDK (stdio)'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Database className="h-4 w-4 text-blue-600" />
            SQLite Demo Database
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">
            {status?.counts
              ? `${status.counts.transactions} Transactions • ${status.counts.disputes} Disputes`
              : 'Loading...'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {status?.counts?.mcp_calls || 0} recorded MCP tool calls stored locally.
          </p>
        </div>
      </div>

      {/* Live MCP Tools List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Registered MCP Server Tools
              </h2>
              <p className="text-xs text-slate-500">
                Discovered dynamically from <code className="font-mono">mcp_server/server.py</code>{' '}
                via <code className="font-mono">GET /api/mcp/tools</code>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(mcpTools?.tools || []).map((tool) => (
            <div
              key={tool.name}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <p className="font-mono text-xs font-bold text-indigo-700">{tool.name}</p>
              <p className="mt-1 text-xs font-semibold text-slate-800">{tool.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{tool.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent MCP Activity Audit Log */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">MCP Execution Audit Log</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Latest tool calls executed by the ResolveMate AI agent (
          <code className="font-mono">GET /api/mcp/activity</code>)
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4">Tool</th>
                <th className="py-2.5 pr-4">Dispute ID</th>
                <th className="py-2.5 pr-4">Summary</th>
                <th className="py-2.5 pr-4">Duration</th>
                <th className="py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-indigo-700">
                    {a.tool_name}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-slate-700">{a.dispute_id || '—'}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{a.summary}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{a.duration_ms}ms</td>
                  <td className="py-2.5 text-slate-500">{formatDateTime(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

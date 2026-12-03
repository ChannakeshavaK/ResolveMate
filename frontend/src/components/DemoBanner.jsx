import { Info } from 'lucide-react';

export default function DemoBanner() {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-900">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
      <p>
        <span className="font-semibold">Simulated Academic Demo:</span> All transactions and
        verification checks use local SQLite demo data via our Python MCP Server. No real bank
        accounts, UPI PINs, or payment rails are accessed.
      </p>
    </div>
  );
}

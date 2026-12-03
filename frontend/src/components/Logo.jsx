import { ShieldCheck } from 'lucide-react';

export default function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
        <ShieldCheck className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span className="text-base font-bold tracking-tight text-slate-900">
            Resolve<span className="text-indigo-600">Mate</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
            MCP Dispute AI
          </span>
        </div>
      )}
    </div>
  );
}

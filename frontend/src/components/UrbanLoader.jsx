import React from 'react';

export function UrbanLoader({ label = 'Syncing UrbanBridge', sublabel = 'Fetching live grievances, telemetry & alerts…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3.5 py-16 text-center ub-fade-up"
    >
      <div className="relative w-16 h-16 flex items-center justify-center" aria-hidden="true">
        <div className="ub-ring-outer absolute inset-0 rounded-full border-2 border-transparent border-t-orange-400 border-r-emerald-400" />
        <div className="ub-ring-inner absolute inset-2 rounded-full border-2 border-transparent border-b-sky-400 border-l-orange-500/80" />
        <div className="ub-pulse-dot w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />
      </div>
      <div className="space-y-1">
        <p className="font-display font-semibold text-sm text-white tracking-wide">{label}</p>
        {sublabel && <p className="text-xs text-slate-400">{sublabel}</p>}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-label="Loading dashboard" className="space-y-6 ub-fade-up">
      <div className="h-24 rounded-2xl bg-white/[0.04] border border-white/10 ub-shimmer" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-white/[0.04] border border-white/10 ub-shimmer" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="h-72 rounded-2xl bg-white/[0.04] border border-white/10 lg:col-span-2 ub-shimmer" />
        <div className="h-72 rounded-2xl bg-white/[0.04] border border-white/10 ub-shimmer" />
      </div>
    </div>
  );
}

export default UrbanLoader;

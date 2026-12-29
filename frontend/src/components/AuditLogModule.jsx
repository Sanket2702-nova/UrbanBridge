import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { apiRequest } from '../api';

const ACTION_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'complaint.assigned', label: 'Complaint Assigned' },
  { value: 'complaint.status_updated', label: 'Status Updated' },
  { value: 'complaint.rated', label: 'Citizen Rated' },
  { value: 'complaint.reopened', label: 'Complaint Reopened' },
  { value: 'complaint.deleted', label: 'Complaint Deleted' },
  { value: 'user.created', label: 'User Created' },
  { value: 'user.updated', label: 'User Updated' },
  { value: 'user.deleted', label: 'User Deleted' },
  { value: 'emergency.triggered', label: 'SOS Triggered' },
  { value: 'emergency.resolved', label: 'SOS Resolved' },
];

export default function AuditLogModule({ token, onUnauthorized }) {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = actionFilter !== 'all' ? `?action=${encodeURIComponent(actionFilter)}` : '';
      const data = await apiRequest(`/audit-logs${qs}`, { token });
      setLogs(data.logs || []);
    } catch (err) {
      if (err.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, actionFilter, onUnauthorized]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            System Audit Log
          </h3>
          <p className="text-sm text-slate-400">
            Track assignments, status changes, reopens, ratings, user management, and SOS events.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="py-2 px-3 rounded-xl glass-input text-xs"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#141C19] text-white">
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadLogs}
            className="py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/20 border border-red-400/30 text-red-200 text-xs">
          {error}
        </div>
      )}

      <div className="p-6 rounded-2xl glass-dark">
        {loading ? (
          <p className="text-xs text-slate-400">Loading audit events...</p>
        ) : logs.length === 0 ? (
          <p className="text-xs text-slate-400">No audit events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider">
                  <th className="pb-3 pr-4">Time</th>
                  <th className="pb-3 pr-4">Actor</th>
                  <th className="pb-3 pr-4">Action</th>
                  <th className="pb-3 pr-4">Target</th>
                  <th className="pb-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((log) => (
                  <tr key={log.id} className="text-slate-300 hover:bg-white/[0.03]">
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-400">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-semibold text-white">{log.actorName}</span>
                      <span className="ml-1.5 text-[10px] uppercase tracking-wider text-slate-400">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="py-0.5 px-2 rounded-full bg-orange-500/15 border border-orange-400/30 text-orange-300 font-semibold">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-300">
                      {log.targetType}{log.targetId ? ` #${log.targetId}` : ''}
                    </td>
                    <td className="py-3 text-slate-400 max-w-xs truncate" title={JSON.stringify(log.details)}>
                      {Object.entries(log.details || {})
                        .filter(([, v]) => v !== null && v !== undefined && v !== '')
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' • ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

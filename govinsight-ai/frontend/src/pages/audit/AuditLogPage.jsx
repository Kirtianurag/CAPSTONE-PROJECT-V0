import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Search, User, Clock, Globe, RefreshCw } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

const demoLogs = [
  { _id: '1', action: 'PROJECT_CREATED', entity: 'Project', entityName: 'NH-44 Highway Extension', user: { name: 'Rahul Kumar', role: 'admin' }, details: 'Created new project GOV-2024-001 (NH-44 Highway Extension)', ip: '192.168.1.10', timestamp: '2024-09-12T10:00:00Z' },
  { _id: '2', action: 'USER_LOGIN', entity: 'User', entityName: 'Priya Sharma', user: { name: 'Priya Sharma', role: 'investigator' }, details: 'User Priya Sharma signed in successfully', ip: '192.168.1.15', timestamp: '2024-09-12T09:45:00Z' },
  { _id: '3', action: 'INVESTIGATION_CREATED', entity: 'Investigation', entityName: 'INV-00001', user: { name: 'Rahul Kumar', role: 'admin' }, details: 'Opened investigation INV-00001 for NH-44 Highway', ip: '192.168.1.10', timestamp: '2024-09-11T14:30:00Z' },
  { _id: '4', action: 'PROJECT_UPDATED', entity: 'Project', entityName: 'Metro Rail Phase III', user: { name: 'Suresh Patel', role: 'officer' }, details: 'Updated progress to 58%, status changed to Delayed', ip: '192.168.1.20', timestamp: '2024-09-11T11:15:00Z' },
  { _id: '5', action: 'AI_ANALYSIS_EXECUTED', entity: 'Project', entityName: 'Solar Power Plant', user: { name: 'System', role: 'system' }, details: 'AI risk analysis completed. Score: 72/100 (HIGH)', ip: '127.0.0.1', timestamp: '2024-09-10T08:00:00Z' },
  { _id: '6', action: 'DOCUMENT_UPLOADED', entity: 'Document', entityName: 'site_inspection_report.pdf', user: { name: 'Suresh Patel', role: 'officer' }, details: 'Uploaded site_inspection_report.pdf — Administrative Sanction Order', ip: '192.168.1.20', timestamp: '2024-09-09T16:00:00Z' },
  { _id: '7', action: 'INVESTIGATION_UPDATED', entity: 'Investigation', entityName: 'INV-00002', user: { name: 'Priya Sharma', role: 'investigator' }, details: 'Status changed to Evidence Collection', ip: '192.168.1.15', timestamp: '2024-09-08T10:30:00Z' },
  { _id: '8', action: 'USER_CREATED', entity: 'User', entityName: 'Amit Verma', user: { name: 'Rahul Kumar', role: 'admin' }, details: 'Created new auditor account', ip: '192.168.1.10', timestamp: '2024-09-07T09:00:00Z' },
];

const actionColor = {
  'PROJECT_CREATED': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'PROJECT_UPDATED': 'bg-blue-50 text-blue-700 border border-blue-200',
  'PROJECT_DELETED': 'bg-red-50 text-red-700 border border-red-200',
  'USER_LOGIN': 'bg-sky-50 text-sky-700 border border-sky-200',
  'USER_REGISTERED': 'bg-purple-50 text-purple-700 border border-purple-200',
  'USER_CREATED': 'bg-purple-50 text-purple-700 border border-purple-200',
  'USER_UPDATED': 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  'USER_DELETED': 'bg-red-50 text-red-700 border border-red-200',
  'INVESTIGATION_CREATED': 'bg-amber-50 text-amber-700 border border-amber-200',
  'INVESTIGATION_UPDATED': 'bg-amber-50 text-amber-700 border border-amber-200',
  'EVIDENCE_UPLOADED': 'bg-violet-50 text-violet-700 border border-violet-200',
  'AI_ANALYSIS': 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  'AI_ANALYSIS_EXECUTED': 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  'DOCUMENT_UPLOADED': 'bg-violet-50 text-violet-700 border border-violet-200',
  'DOCUMENT_REVIEWED': 'bg-blue-50 text-blue-700 border border-blue-200',
  'PASSWORD_CHANGED': 'bg-amber-50 text-amber-700 border border-amber-200',
  'PASSWORD_RESET_REQUESTED': 'bg-amber-50 text-amber-700 border border-amber-200',
  'PASSWORD_RESET': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'VENDOR_CREATED': 'bg-teal-50 text-teal-700 border border-teal-200',
  'VENDOR_UPDATED': 'bg-teal-50 text-teal-700 border border-teal-200',
  'VENDOR_DELETED': 'bg-red-50 text-red-700 border border-red-200',
  'PAYMENT_CREATED': 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'DATA_SYNC_EXECUTED': 'bg-cyan-50 text-cyan-700 border border-cyan-200',
};

function formatAuditTimestamp(log) {
  const raw = log.timestamp || log.createdAt || log.updatedAt;
  if (!raw) return 'Recorded';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return 'Recorded';
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function resolveLogDetails(log) {
  if (log.details && String(log.details).trim()) return log.details;
  if (log.description && String(log.description).trim()) return log.description;
  const actor = log.user?.name || log.userName || 'User';
  const actionLabel = String(log.action || 'Activity').replace(/_/g, ' ').toLowerCase();
  const target = log.entityName ? ` (${log.entityName})` : '';
  return `${actor} performed ${actionLabel} on ${log.entity || 'System'}${target}`;
}

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  useEffect(() => { loadLogs(); }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/audit-logs');
      setLogs(res.data?.data || []);
    } catch {
      setLogs(demoLogs);
    } finally {
      setLoading(false);
    }
  };

  const availableActions = Array.from(new Set(logs.map(l => l.action).filter(Boolean)));

  const filtered = logs.filter(l => {
    if (actionFilter !== 'ALL' && l.action !== actionFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const detailsText = resolveLogDetails(l).toLowerCase();
    const ipText = (l.ip || l.ipAddress || '').toLowerCase();
    const userText = (l.user?.name || l.userName || '').toLowerCase();
    const roleText = (l.user?.role || l.userRole || '').toLowerCase();
    const actionText = (l.action || '').toLowerCase();
    const entityText = `${l.entity || ''} ${l.entityName || ''}`.toLowerCase();
    return (
      actionText.includes(q) ||
      detailsText.includes(q) ||
      userText.includes(q) ||
      roleText.includes(q) ||
      ipText.includes(q) ||
      entityText.includes(q)
    );
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-900">Audit Logs</h1>
            <p className="text-sm text-slate-500">Complete trail of all system activities, details, and client IP addresses.</p>
          </div>
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm transition-all w-fit"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh Logs
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input-field pl-10 text-sm"
              placeholder="Search action, user, details, or IP address..."
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-500"
          >
            <option value="ALL">All Actions</option>
            {availableActions.map(act => (
              <option key={act} value={act}>{act.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-royal-500/30 border-t-royal-500 rounded-full animate-spin" />
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70">
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-slate-600">Timestamp</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-slate-600">Action</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-slate-600">User</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-slate-600">Details</th>
                    <th className="text-left p-4 text-xs font-bold uppercase tracking-wider text-slate-600">IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-xs text-slate-500">
                        <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        No matching audit log entries found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((log, i) => {
                      const actorName = log.user?.name || log.userName || 'System';
                      const actorRole = log.user?.role || log.userRole || 'system';
                      const ipValue = log.ip || log.ipAddress || '127.0.0.1';
                      const detailsText = resolveLogDetails(log);

                      return (
                        <tr key={log._id || i} className="border-b border-slate-100 hover:bg-slate-50/70 transition-colors align-top">
                          <td className="p-4 text-xs text-slate-600 whitespace-nowrap font-medium">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {formatAuditTimestamp(log)}
                            </span>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${actionColor[log.action] || 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                              {(log.action || 'ACTIVITY').replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                              <span className="text-slate-900 font-semibold text-xs">{actorName}</span>
                              <span className="text-xs text-slate-500 capitalize">({actorRole})</span>
                            </div>
                          </td>
                          <td className="p-4 text-xs text-slate-700 min-w-[260px] max-w-md">
                            <p className="font-medium text-slate-800 leading-relaxed">{detailsText}</p>
                            {(log.entity || log.entityName) && (
                              <span className="inline-block mt-1 text-[10.5px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {log.entity}{log.entityName ? ` · ${log.entityName}` : ''}
                              </span>
                            )}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md">
                              <Globe className="w-3 h-3 text-slate-500" />
                              {ipValue}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}

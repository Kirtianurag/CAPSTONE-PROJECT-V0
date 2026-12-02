import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle, Filter, Search, ArrowRight, ShieldCheck, Eye,
  Clock, CheckCircle, RefreshCw, XCircle, FileSearch, Building2,
  FolderOpen, Layers
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import ResponsibleAIBanner from '../../components/common/ResponsibleAIBanner.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AlertsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    loadAlerts();
  }, [severityFilter, statusFilter, typeFilter]);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const params = {};
      if (severityFilter) params.severity = severityFilter;
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;

      const res = await api.get('/anomalies', { params });
      setAlerts(res.data.data || []);
    } catch (err) {
      // Fallback realistic demo alerts if DB is initializing
      setAlerts([
        {
          _id: 'alt-1',
          type: 'Progress Discrepancy',
          severity: 'HIGH',
          description: 'Budget utilization (76%) significantly exceeds reported physical progress (31%).',
          reasons: ['₹9.5 Cr spent vs 31% physical output', 'Disbursement velocity 2.4x higher than milestone verification'],
          detectedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
          status: 'New',
          project: { _id: '1', name: 'NH-44 Highway Extension', projectId: 'GOV-2024-001', state: 'Maharashtra', district: 'Nagpur', riskScore: 87 }
        },
        {
          _id: 'alt-2',
          type: 'Timeline Anomaly',
          severity: 'HIGH',
          description: 'Project is delayed by 89 days beyond scheduled completion without an approved extension.',
          reasons: ['Milestone 3 overdue by 62 days', 'Zero contractor activity logs recorded in past 21 days'],
          detectedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          status: 'Under Review',
          project: { _id: '2', name: 'Drinking Water Pipeline Project', projectId: 'GOV-2024-011', state: 'Madhya Pradesh', district: 'Bhopal', riskScore: 85 }
        },
        {
          _id: 'alt-3',
          type: 'Cost Overrun',
          severity: 'MEDIUM',
          description: 'Estimated cost exceeds district peer median for solar installations by 2.1 standard deviations.',
          reasons: ['Sanction cost ₹20.0 Cr vs district median ₹11.5 Cr', 'Equipment sub-contracts lack comparative market rates'],
          detectedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
          status: 'Under Review',
          project: { _id: '3', name: 'Solar Power Plant Phase II', projectId: 'GOV-2024-003', state: 'Rajasthan', district: 'Jodhpur', riskScore: 72 }
        },
        {
          _id: 'alt-4',
          type: 'Vendor Pattern',
          severity: 'MEDIUM',
          description: 'Contractor is concurrently executing 5 infrastructure packages across adjoining constituencies.',
          reasons: ['Capacity threshold warning: 5 active contracts totaling ₹45 Cr', 'Equipment share across sites requires verification'],
          detectedAt: new Date(Date.now() - 3600000 * 72).toISOString(),
          status: 'New',
          project: { _id: '4', name: 'Bridge Construction over River Damodar', projectId: 'GOV-2024-009', state: 'West Bengal', district: 'Kolkata', riskScore: 68 }
        },
        {
          _id: 'alt-5',
          type: 'Document Inconsistency',
          severity: 'LOW',
          description: 'Uploaded tender document value diverges from state sanction portal entry by 8.4%.',
          reasons: ['Document amount ₹4.8 Cr vs system sanctioned ₹4.4 Cr'],
          detectedAt: new Date(Date.now() - 3600000 * 96).toISOString(),
          status: 'Resolved',
          project: { _id: '5', name: 'District Hospital Upgrade', projectId: 'GOV-2024-004', state: 'Tamil Nadu', district: 'Madurai', riskScore: 28 }
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = alerts.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      a.description?.toLowerCase().includes(q) ||
      a.type?.toLowerCase().includes(q) ||
      a.project?.name?.toLowerCase().includes(q) ||
      a.project?.projectId?.toLowerCase().includes(q)
    );
  });

  const getSeverityBadge = (s) => {
    switch (s) {
      case 'HIGH':
      case 'CRITICAL':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'MEDIUM':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  const getStatusBadge = (st) => {
    switch (st) {
      case 'New':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Under Review':
      case 'Investigating':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Resolved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const canUpdateAlert = ['officer', 'investigator', 'auditor'].includes(user?.role);

  const handleStatusUpdate = async (item, nextStatus) => {
    try {
      if (/^[a-f\d]{24}$/i.test(String(item._id || ''))) {
        await api.put(`/anomalies/${item._id}`, { status: nextStatus });
      }
      setAlerts(prev => prev.map(a => (a._id === item._id ? { ...a, status: nextStatus } : a)));
    } catch (err) {
      console.error('Failed to update anomaly status:', err);
    }
  };

  const handleStartInvestigation = (item) => {
    navigate('/investigations', {
      state: {
        fromAlert: true,
        projectId: item.project?._id,
        anomalyId: item._id,
        title: `Investigation: ${item.type} in ${item.project?.name}`,
        description: item.description
      }
    });
  };

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">Risk Alerts & Anomaly Signals</h1>
              <span className="bg-red-50 text-red-700 text-xs px-2.5 py-0.5 rounded-full border border-red-200 font-bold">
                {alerts.length} Total
              </span>
            </div>
            <p className="text-sm text-slate-500 font-medium">
              AI-flagged discrepancies, progress mismatches, and execution variances requiring official verification.
            </p>
          </div>
          <button
            onClick={loadAlerts}
            className="px-3.5 py-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs flex items-center gap-2 self-start sm:self-auto transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Signals
          </button>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">High Severity Alerts</p>
            <p className="text-2xl lg:text-3xl font-display font-extrabold text-rose-600">
              {alerts.filter(a => a.severity === 'HIGH' || a.severity === 'CRITICAL').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">Under Investigation</p>
            <p className="text-2xl lg:text-3xl font-display font-extrabold text-purple-600">
              {alerts.filter(a => a.status === 'Under Review' || a.status === 'Investigating').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">New Unassigned</p>
            <p className="text-2xl lg:text-3xl font-display font-extrabold text-blue-600">
              {alerts.filter(a => a.status === 'New').length}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">Resolved Cases</p>
            <p className="text-2xl lg:text-3xl font-display font-extrabold text-emerald-600">
              {alerts.filter(a => a.status === 'Resolved').length}
            </p>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by project name, project ID, or anomaly pattern..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All Severities</option>
              <option value="HIGH">High Severity</option>
              <option value="MEDIUM">Medium Severity</option>
              <option value="LOW">Low Severity</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="New">New</option>
              <option value="Under Review">Under Review</option>
              <option value="Resolved">Resolved</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All Types</option>
              <option value="Progress Discrepancy">Progress Discrepancy</option>
              <option value="Timeline Anomaly">Timeline Anomaly</option>
              <option value="Cost Overrun">Cost Overrun</option>
              <option value="Vendor Pattern">Vendor Pattern</option>
              <option value="Document Inconsistency">Document Inconsistency</option>
            </select>
          </div>
        </div>

        {/* Alerts List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center shadow-xs">
            <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No Flagged Alerts Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              All projects within current filter criteria conform to normal execution and expenditure parameters.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((alert) => (
              <motion.div
                key={alert._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-blue-300 hover:shadow-md transition-all shadow-xs"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Left: Info */}
                  <div className="space-y-2.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase ${getSeverityBadge(alert.severity)}`}>
                        {alert.severity} RISK
                      </span>
                      <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200">
                        {alert.type}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getStatusBadge(alert.status)}`}>
                        {alert.status}
                      </span>
                      <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(alert.detectedAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {alert.description}
                    </h3>

                    {alert.project && (
                      <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                        <span className="text-blue-600 font-bold font-mono">{alert.project.projectId}</span>
                        <span>•</span>
                        <span className="text-slate-900 font-bold">{alert.project.name}</span>
                        <span>•</span>
                        <span>{alert.project.district}, {alert.project.state}</span>
                        <span>•</span>
                        <span className="text-amber-800 font-bold font-mono bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Risk: {alert.project.riskScore}/100
                        </span>
                      </div>
                    )}

                    {alert.reasons && alert.reasons.length > 0 && (
                      <div className="pt-2">
                        <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1.5">
                          Contributing Reasons:
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {alert.reasons.map((r, i) => (
                            <span key={i} className="text-xs text-slate-700 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 font-medium">
                              • {r}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Actions */}
                  <div className="flex items-center flex-wrap gap-2 lg:self-center shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    {canUpdateAlert && alert.status === 'New' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(alert, 'Under Review')}
                        className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        Review
                      </button>
                    )}
                    {canUpdateAlert && alert.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(alert, 'Resolved')}
                        className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Resolve
                      </button>
                    )}
                    {canUpdateAlert && alert.status !== 'Dismissed' && alert.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(alert, 'Dismissed')}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Dismiss
                      </button>
                    )}
                    {alert.project?._id && (
                      <Link
                        to={`/projects/${alert.project._id}`}
                        className="px-3.5 py-2 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-xs rounded-xl border border-slate-200 shadow-2xs transition-colors flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Project
                      </Link>
                    )}
                    <button
                      onClick={() => handleStartInvestigation(alert)}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileSearch className="w-3.5 h-3.5" /> Start Case
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

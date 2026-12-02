import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Search, AlertTriangle, Clock, CheckCircle, ArrowUpRight } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

export default function InvestigatorDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const res = await api.get('/analytics/investigator');
      setData(res.data.data);
    } catch {
      setData({
        totalCases: 6, openCases: 3, underReviewCases: 2, highPriorityCases: 2,
        investigations: [
          { _id: '1', investigationId: 'INV-00001', title: 'Cost Overrun Investigation — NH-44', status: 'Under Review', priority: 'HIGH', project: { name: 'NH-44 Highway Extension', riskScore: 87 }, updatedAt: '2024-09-10' },
          { _id: '2', investigationId: 'INV-00002', title: 'Vendor Pattern Anomaly — Solar Plant', status: 'Evidence Collection', priority: 'HIGH', project: { name: 'Solar Power Plant', riskScore: 72 }, updatedAt: '2024-09-08' },
          { _id: '3', investigationId: 'INV-00003', title: 'Budget Discrepancy — Irrigation Canal', status: 'Open', priority: 'MEDIUM', project: { name: 'Irrigation Canal Project', riskScore: 82 }, updatedAt: '2024-09-06' },
          { _id: '4', investigationId: 'INV-00004', title: 'Progress Report Inconsistency', status: 'Resolved', priority: 'LOW', project: { name: 'School Digital Infrastructure', riskScore: 18 }, updatedAt: '2024-09-01' }
        ]
      });
    } finally { setLoading(false); }
  };

  if (loading) {
    return (
      <DashboardLayout light={true}>
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  const statusColor = {
    'Open': 'bg-blue-50 text-blue-700 border-blue-200',
    'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
    'Evidence Collection': 'bg-purple-50 text-purple-700 border-purple-200',
    'Escalated': 'bg-red-50 text-red-700 border-red-200',
    'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'False Positive': 'bg-slate-100 text-slate-700 border-slate-200'
  };
  const prioColor = {
    'HIGH': 'text-red-600',
    'CRITICAL': 'text-red-700',
    'MEDIUM': 'text-amber-600',
    'LOW': 'text-emerald-700'
  };

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="pb-2 border-b border-slate-200/80">
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight mb-1">
            Investigator Dashboard
          </h1>
          <p className="text-slate-600 text-sm font-medium">
            Manage assigned audit investigations, field evidence logs, and case findings.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: Search, label: 'Total Cases', value: data.totalCases, color: 'from-blue-500 to-cyan-500' },
            { icon: AlertTriangle, label: 'Open Cases', value: data.openCases, color: 'from-amber-500 to-orange-500' },
            { icon: Clock, label: 'Under Review', value: data.underReviewCases, color: 'from-purple-500 to-violet-500' },
            { icon: CheckCircle, label: 'High Priority', value: data.highPriorityCases, color: 'from-red-500 to-rose-500' }
          ].map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs"
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center shadow-sm mb-4`}>
                <s.icon className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-display font-extrabold text-slate-900">{s.value}</p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-display font-bold text-slate-900">Assigned Investigation Cases</h3>
            <Link to="/investigations" className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1">
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {(data.investigations || []).map((inv) => (
              <Link
                key={inv._id}
                to={`/investigations/${inv._id}`}
                className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200/80 rounded-xl hover:bg-blue-50/40 hover:border-blue-200 transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
                  <Search className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{inv.title}</p>
                  <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                    <span className="font-mono font-bold text-blue-700">{inv.investigationId}</span> · {inv.project?.name || 'Project'}
                  </p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusColor[inv.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                  {inv.status}
                </span>
                <span className={`text-xs font-bold ${prioColor[inv.priority] || 'text-amber-600'}`}>
                  {inv.priority}
                </span>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}

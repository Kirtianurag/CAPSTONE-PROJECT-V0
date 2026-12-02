import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FolderOpen, AlertTriangle, Clock, Plus, RefreshCw } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

const formatCr = (v = 0) => `₹${((Number(v) || 0) / 10000000).toFixed(1)} Cr`;

const STATUS_BADGE = {
  Delayed: 'bg-red-50 text-red-700 border-red-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Planned: 'bg-slate-100 text-slate-700 border-slate-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200'
};

export default function OfficerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await api.get('/analytics/officer');
      setData(res.data.data);
    } catch {
      setData({
        totalProjects: 8, highRiskCount: 3, delayedCount: 2,
        projects: [
          { _id: '1', name: 'NH-44 Highway Extension', state: 'Maharashtra', riskScore: 87, riskLevel: 'HIGH', physicalProgress: 31, status: 'Delayed', approvedBudget: 12500000000, amountSpent: 9500000000 },
          { _id: '2', name: 'Smart City Water Network', state: 'Karnataka', riskScore: 35, riskLevel: 'LOW', physicalProgress: 55, status: 'In Progress', approvedBudget: 8500000000, amountSpent: 4200000000 },
          { _id: '3', name: 'Solar Power Plant Phase II', state: 'Rajasthan', riskScore: 72, riskLevel: 'HIGH', physicalProgress: 48, status: 'Delayed', approvedBudget: 20000000000, amountSpent: 14500000000 },
          { _id: '4', name: 'District Hospital Upgrade', state: 'Tamil Nadu', riskScore: 28, riskLevel: 'LOW', physicalProgress: 67, status: 'In Progress', approvedBudget: 4500000000, amountSpent: 2800000000 },
          { _id: '5', name: 'Rural Road Connectivity', state: 'Uttar Pradesh', riskScore: 65, riskLevel: 'MEDIUM', physicalProgress: 40, status: 'In Progress', approvedBudget: 6000000000, amountSpent: 5200000000 }
        ],
        highRiskProjects: [], delayedProjects: []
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

  const riskBadge = (level) =>
    level === 'HIGH' || level === 'CRITICAL'
      ? 'bg-red-50 text-red-700 border-red-200'
      : level === 'MEDIUM'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight mb-1">
              Officer Dashboard
            </h1>
            <p className="text-slate-600 text-sm font-medium">
              Monitor assigned works, physical milestone progress, and AI risk alerts.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <Link
              to="/projects/new"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> New Project
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[
            { icon: FolderOpen, label: 'My Projects', value: data.totalProjects, color: 'from-blue-500 to-cyan-500' },
            { icon: AlertTriangle, label: 'High-Risk Flagged', value: data.highRiskCount, color: 'from-red-500 to-orange-500' },
            { icon: Clock, label: 'Delayed Works', value: data.delayedCount, color: 'from-amber-500 to-yellow-500' }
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

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-display font-bold text-slate-900">Assigned Projects</h3>
            <Link to="/projects" className="text-xs font-bold text-blue-600 hover:underline">Manage All →</Link>
          </div>

          {(data.projects || []).length === 0 ? (
            <div className="py-12 px-4 text-center bg-slate-50/70 border border-slate-200 rounded-xl space-y-3">
              <FolderOpen className="w-10 h-10 text-slate-300 mx-auto" />
              <div>
                <p className="text-sm font-bold text-slate-800">No Projects Assigned Yet</p>
                <p className="text-xs text-slate-500 mt-1">Register a new infrastructure work or inspect active projects.</p>
              </div>
              <div className="flex justify-center gap-2.5 pt-1">
                <Link to="/projects/new" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold">
                  + Register Project
                </Link>
                <Link to="/projects" className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold">
                  View All Works
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-4 font-bold">Project</th>
                    <th className="py-3 px-4 font-bold">State</th>
                    <th className="py-3 px-4 font-bold">Budget</th>
                    <th className="py-3 px-4 font-bold">Progress</th>
                    <th className="py-3 px-4 font-bold">Risk Score</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.projects || []).map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link to={`/projects/${p._id}`} className="text-slate-900 hover:text-blue-700 font-bold text-xs sm:text-sm block">
                          {p.name}
                        </Link>
                        {p.projectId && <span className="font-mono text-[11px] font-semibold text-blue-700">{p.projectId}</span>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 text-xs font-medium whitespace-nowrap">{p.state}</td>
                      <td className="py-3.5 px-4 text-slate-900 font-mono text-xs font-bold whitespace-nowrap">{formatCr(p.approvedBudget)}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.round(p.physicalProgress || 0)}%` }} />
                          </div>
                          <span className="text-slate-700 font-bold text-xs tabular-nums">{Math.round(p.physicalProgress || 0)}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${riskBadge(p.riskLevel)}`}>
                          {Math.round(p.riskScore || 0)}/100
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[p.status] || STATUS_BADGE['In Progress']}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link to={`/projects/${p._id}`} className="text-blue-600 hover:text-blue-800 text-xs font-bold">
                          View →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>
    </DashboardLayout>
  );
}

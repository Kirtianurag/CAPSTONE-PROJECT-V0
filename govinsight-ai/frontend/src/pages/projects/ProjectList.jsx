import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, FolderOpen, MapPin, Edit3, Trash2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const demoProjects = [
  { _id: '1', projectId: 'GOV-2024-001', name: 'NH-44 Highway Extension', department: 'NHAI', state: 'Maharashtra', district: 'Nagpur', projectType: 'Road Construction', approvedBudget: 12500000000, amountSpent: 9500000000, physicalProgress: 31, status: 'Delayed', riskScore: 87, riskLevel: 'HIGH' },
  { _id: '2', projectId: 'GOV-2024-002', name: 'Smart City Water Network', department: 'Urban Development', state: 'Karnataka', district: 'Bengaluru', projectType: 'Water Supply', approvedBudget: 8500000000, amountSpent: 4200000000, physicalProgress: 55, status: 'In Progress', riskScore: 35, riskLevel: 'LOW' },
  { _id: '3', projectId: 'GOV-2024-003', name: 'Solar Power Plant Phase II', department: 'Energy', state: 'Rajasthan', district: 'Jodhpur', projectType: 'Energy', approvedBudget: 20000000000, amountSpent: 14500000000, physicalProgress: 48, status: 'Delayed', riskScore: 72, riskLevel: 'HIGH' },
  { _id: '4', projectId: 'GOV-2024-004', name: 'District Hospital Upgrade', department: 'Health', state: 'Tamil Nadu', district: 'Madurai', projectType: 'Healthcare', approvedBudget: 4500000000, amountSpent: 2800000000, physicalProgress: 67, status: 'In Progress', riskScore: 28, riskLevel: 'LOW' },
  { _id: '5', projectId: 'GOV-2024-005', name: 'Rural Road Connectivity', department: 'PMGSY', state: 'Uttar Pradesh', district: 'Lucknow', projectType: 'Road Construction', approvedBudget: 6000000000, amountSpent: 5200000000, physicalProgress: 40, status: 'In Progress', riskScore: 65, riskLevel: 'MEDIUM' },
  { _id: '6', projectId: 'GOV-2024-006', name: 'Metro Rail Phase III', department: 'Metro Corp', state: 'Delhi', district: 'New Delhi', projectType: 'Infrastructure', approvedBudget: 50000000000, amountSpent: 32000000000, physicalProgress: 58, status: 'In Progress', riskScore: 45, riskLevel: 'MEDIUM' }
];

const formatCr = (v) => `₹${((Number(v) || 0) / 10000000).toFixed(1)} Cr`;
const riskBadgeClass = (level) =>
  level === 'HIGH' || level === 'CRITICAL'
    ? 'bg-red-50 text-red-700 border-red-200'
    : level === 'MEDIUM'
    ? 'bg-amber-50 text-amber-800 border-amber-200'
    : 'bg-emerald-50 text-emerald-700 border-emerald-200';
const statusBadgeClass = (status) =>
  status === 'Delayed'
    ? 'bg-red-50 text-red-700 border-red-200'
    : status === 'Completed'
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : 'bg-blue-50 text-blue-700 border-blue-200';

export default function ProjectList() {
  const { user } = useAuth();
  const feedback = useFeedback();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRisk, setFilterRisk] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => { loadProjects(); }, []);

  const loadProjects = async () => {
    try {
      const res = await api.get('/projects?limit=100');
      setProjects(res.data.data);
    } catch { setProjects(demoProjects); }
    finally { setLoading(false); }
  };

  const handleDelete = async (e, project) => {
    e.preventDefault();
    e.stopPropagation();
    const ok = await feedback.confirm({
      title: 'Delete Project',
      message: `Delete project "${project.name}" (${project.projectId})? This action cannot be undone.`,
      confirmText: 'Delete Project',
      tone: 'danger'
    });
    if (!ok) return;
    try {
      await api.delete(`/projects/${project._id}`);
      setProjects(prev => prev.filter(p => p._id !== project._id));
      feedback.success(`Deleted ${project.name}.`);
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Failed to delete project');
    }
  };

  const canManage = user?.role === 'admin' || user?.role === 'officer';
  const canDelete = user?.role === 'admin';

  const filtered = projects.filter(p => {
    if (search && !p.name?.toLowerCase().includes(search.toLowerCase()) && !p.projectId?.toLowerCase().includes(search.toLowerCase()) && !p.state?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterRisk && p.riskLevel !== filterRisk) return false;
    if (filterStatus && p.status !== filterStatus) return false;
    return true;
  });

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
              {user?.role === 'vendor' ? 'My Awarded Contracts' : 'Projects'}
            </h1>
            <p className="text-sm text-slate-600 font-medium mt-1">
              {user?.role === 'vendor'
                ? 'View government infrastructure contracts awarded to your company and track execution compliance.'
                : 'Manage and monitor all government infrastructure projects.'}
            </p>
          </div>
          {canManage && (
            <Link to="/projects/new" className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center gap-2 text-xs w-fit shadow-xs transition-colors">
              <Plus className="w-4 h-4" /> New Project
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500"
              placeholder="Search projects by name, ID, or state..."
            />
          </div>
          <select
            value={filterRisk}
            onChange={e => setFilterRisk(e.target.value)}
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500 min-w-[150px]"
          >
            <option value="">All Risk Levels</option>
            <option value="LOW">Low Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="HIGH">High Risk</option>
          </select>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:border-blue-500 min-w-[150px]"
          >
            <option value="">All Statuses</option>
            <option value="Planned">Planned</option>
            <option value="In Progress">In Progress</option>
            <option value="Delayed">Delayed</option>
            <option value="Completed">Completed</option>
            <option value="Under Review">Under Review</option>
          </select>
        </div>

        {/* Project Grid */}
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <FolderOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-slate-600 font-semibold text-sm">No projects found.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((p, i) => (
              <motion.div key={p._id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
                <Link
                  to={`/projects/${p._id}`}
                  className="bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-md rounded-2xl p-5 block transition-all shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{p.name}</p>
                      <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                        <span className="font-mono font-bold text-blue-700">{p.projectId}</span> · {p.department}
                      </p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase flex-shrink-0 ${riskBadgeClass(p.riskLevel)}`}>
                      {p.riskLevel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mb-4">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {p.district}, {p.state}
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200/70 mb-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Budget</p>
                      <p className="text-xs font-extrabold text-slate-900 mt-0.5">{formatCr(p.approvedBudget)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Spent</p>
                      <p className="text-xs font-extrabold text-slate-900 mt-0.5">{formatCr(p.amountSpent)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-500">Risk</p>
                      <p className={`text-xs font-extrabold mt-0.5 ${p.riskLevel === 'HIGH' ? 'text-rose-600' : p.riskLevel === 'MEDIUM' ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {Math.round(p.riskScore || 0)}/100
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${Math.round(p.physicalProgress || 0)}%` }} />
                      </div>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">{Math.round(p.physicalProgress || 0)}%</span>
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(p.status)}`}>
                      {p.status}
                    </span>
                  </div>

                  {(canManage || canDelete) && /^[a-f\d]{24}$/i.test(String(p._id || '')) && (
                    <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                      {canManage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigate(`/projects/${p._id}/edit`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  )}
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

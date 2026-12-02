import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Plus, X, AlertTriangle } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const demoInvestigations = [
  { _id: '1', investigationId: 'INV-00001', title: 'Cost Overrun Investigation — NH-44 Highway', status: 'Under Review', priority: 'HIGH', project: { name: 'NH-44 Highway Extension', projectId: 'GOV-2024-001', riskScore: 87 }, createdBy: { name: 'Admin' }, createdAt: '2024-09-10', assignedTo: { name: 'Priya Sharma' } },
  { _id: '2', investigationId: 'INV-00002', title: 'Vendor Pattern Anomaly — Solar Plant', status: 'Evidence Collection', priority: 'HIGH', project: { name: 'Solar Power Plant', projectId: 'GOV-2024-003', riskScore: 72 }, createdBy: { name: 'Officer' }, createdAt: '2024-09-08', assignedTo: { name: 'Priya Sharma' } },
  { _id: '3', investigationId: 'INV-00003', title: 'Budget Discrepancy — Irrigation Canal', status: 'Open', priority: 'MEDIUM', project: { name: 'Irrigation Canal Project', projectId: 'GOV-2024-007', riskScore: 82 }, createdBy: { name: 'Admin' }, createdAt: '2024-09-06', assignedTo: null },
  { _id: '4', investigationId: 'INV-00004', title: 'Progress Report Review — Water Pipeline', status: 'Resolved', priority: 'LOW', project: { name: 'Drinking Water Pipeline', projectId: 'GOV-2024-011', riskScore: 85 }, createdBy: { name: 'Officer' }, createdAt: '2024-08-20', assignedTo: { name: 'Priya Sharma' } }
];

const statusColor = {
  'Open': 'bg-blue-50 text-blue-700 border-blue-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'Evidence Collection': 'bg-purple-50 text-purple-700 border-purple-200',
  'Escalated': 'bg-red-50 text-red-700 border-red-200',
  'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'False Positive': 'bg-slate-100 text-slate-700 border-slate-200'
};

const prioColor = {
  'CRITICAL': 'text-red-700',
  'HIGH': 'text-red-600',
  'MEDIUM': 'text-amber-600',
  'LOW': 'text-emerald-700'
};

export default function InvestigationList() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [investigations, setInvestigations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [projects, setProjects] = useState([]);
  const [investigators, setInvestigators] = useState([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [form, setForm] = useState({
    project: '',
    anomaly: '',
    title: '',
    description: '',
    priority: 'HIGH',
    assignedTo: ''
  });

  useEffect(() => {
    loadData();
    loadOptions();
  }, []);

  useEffect(() => {
    const st = location.state;
    if (st && (st.projectId || st.fromAlert) && (user?.role === 'admin' || user?.role === 'officer')) {
      const score = Number(st.riskScore || 0);
      setForm({
        project: st.projectId || '',
        anomaly: st.anomalyId || '',
        title: st.title || (st.projectName ? `Risk & Compliance Inquiry — ${st.projectName}` : ''),
        description: st.description || '',
        priority: score >= 70 || st.fromAlert ? 'HIGH' : 'MEDIUM',
        assignedTo: ''
      });
      setShowCreate(true);
    }
  }, [location.state, user?.role]);

  const loadData = async () => {
    try {
      const res = await api.get('/investigations');
      setInvestigations(res.data?.data || []);
    } catch {
      setInvestigations(demoInvestigations);
    } finally {
      setLoading(false);
    }
  };

  const loadOptions = async () => {
    try {
      const projRes = await api.get('/projects?limit=100');
      setProjects(projRes.data?.data || []);
    } catch {}
    if (user?.role === 'admin' || user?.role === 'officer') {
      try {
        const userRes = await api.get('/investigations/investigators');
        setInvestigators(userRes.data?.data || []);
      } catch {}
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateError('');
    setCreating(true);
    try {
      const payload = {
        project: form.project,
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        ...(form.anomaly ? { anomaly: form.anomaly } : {}),
        ...(form.assignedTo ? { assignedTo: form.assignedTo } : {})
      };
      const res = await api.post('/investigations', payload);
      const created = res.data?.data;
      setShowCreate(false);
      setForm({ project: '', anomaly: '', title: '', description: '', priority: 'HIGH', assignedTo: '' });
      if (created?._id) {
        navigate(`/investigations/${created._id}`);
      } else {
        await loadData();
      }
    } catch (err) {
      setCreateError(err?.response?.data?.message || 'Unable to create investigation case (ensure a persisted project is selected).');
    } finally {
      setCreating(false);
    }
  };

  const canCreate = user?.role === 'admin' || user?.role === 'officer';
  const filtered = filterStatus ? investigations.filter(i => i.status === filterStatus) : investigations;

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
              Investigations
            </h1>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Manage official inquiry cases, investigator assignments, and anomaly escalations.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => { setCreateError(''); setShowCreate(true); }}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl flex items-center gap-2 text-xs shadow-xs w-fit cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Investigation
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 shadow-2xs focus:outline-none focus:border-blue-500 min-w-[180px]"
          >
            <option value="">All Statuses</option>
            {Object.keys(statusColor).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <span className="text-xs font-semibold text-slate-500">
            Showing {filtered.length} {filtered.length === 1 ? 'case' : 'cases'}
          </span>
        </div>

        {showCreate && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleCreate}
            className="bg-white border border-blue-200 rounded-2xl p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Open Official Investigation Case</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {createError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Project *</label>
                <select
                  value={form.project}
                  onChange={e => setForm(f => ({ ...f, project: e.target.value }))}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                >
                  <option value="">Select Project...</option>
                  {projects.map(p => (
                    <option key={p._id} value={p._id}>
                      {p.projectId} — {p.name} ({p.state})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Priority Level</label>
                <select
                  value={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                >
                  {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(lvl => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Case Title *</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  required
                  placeholder="e.g. Expenditure vs Physical Milestone Discrepancy Inquiry"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Case Scope &amp; Observations</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Summarize audit flags, progress variance, or anomalous disbursement signals..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              {investigators.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assign Investigator</label>
                  <select
                    value={form.assignedTo}
                    onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  >
                    <option value="">Auto-Assign Available Investigator</option>
                    {investigators.map(inv => (
                      <option key={inv._id} value={inv._id}>
                        {inv.name} ({inv.department || inv.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {creating ? 'Creating Case...' : 'Create Investigation Case'}
              </button>
            </div>
          </motion.form>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm text-slate-500 font-medium">
            No investigation cases match your filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((inv, i) => (
              <motion.div key={inv._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Link
                  to={`/investigations/${inv._id}`}
                  className="bg-white border border-slate-200/90 hover:border-blue-300 hover:shadow-md rounded-2xl p-5 flex items-center gap-4 transition-all shadow-xs"
                >
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
                    <Search className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{inv.title}</p>
                    <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                      <span className="font-mono font-bold text-blue-700">{inv.investigationId}</span> · {inv.project?.name || 'Project'} · Created {new Date(inv.createdAt).toLocaleDateString('en-IN')}
                      {inv.assignedTo?.name ? ` · Assigned: ${inv.assignedTo.name}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusColor[inv.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                      {inv.status}
                    </span>
                    <span className={`text-xs font-bold ${prioColor[inv.priority] || 'text-amber-600'}`}>
                      {inv.priority}
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

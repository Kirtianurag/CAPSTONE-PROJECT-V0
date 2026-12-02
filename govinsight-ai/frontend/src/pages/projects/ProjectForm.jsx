import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Save, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const projectTypes = ['Infrastructure', 'Healthcare', 'Education', 'Water Supply', 'Road Construction', 'Housing', 'Sanitation', 'Energy', 'Agriculture', 'Digital Infrastructure', 'Other'];
const statuses = ['Planned', 'In Progress', 'Delayed', 'Completed', 'Under Review'];
const states = ['Andhra Pradesh', 'Bihar', 'Delhi', 'Gujarat', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal'];

export default function ProjectForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const feedback = useFeedback();
  const isEdit = !!id;
  const [saving, setSaving] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [dupResult, setDupResult] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState({
    projectId: '', name: '', description: '', department: '', state: '', district: '', location: '', latitude: '', longitude: '',
    projectType: 'Infrastructure', approvedBudget: '', amountSpent: 0, physicalProgress: 0, expectedProgress: 0,
    startDate: '', expectedCompletion: '', status: 'Planned', assignedOfficer: '', vendor: ''
  });

  useEffect(() => {
    if (user?.role === 'admin') {
      api.get('/auth/users?role=officer')
        .then(res => setOfficers(res.data?.data || []))
        .catch(() => {});
    }
    if (['admin', 'officer'].includes(user?.role)) {
      api.get('/vendors?limit=100')
        .then(res => setVendors(res.data?.data || []))
        .catch(() => {});
    }
  }, [user?.role]);

  useEffect(() => {
    if (isEdit) loadProject();
  }, [id]);

  const loadProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      const p = res.data.data;
      setForm({
        ...p,
        startDate: p.startDate ? p.startDate.split('T')[0] : '',
        expectedCompletion: p.expectedCompletion ? p.expectedCompletion.split('T')[0] : '',
        latitude: p.latitude || '', longitude: p.longitude || '',
        assignedOfficer: p.assignedOfficer?._id || p.assignedOfficer || '',
        vendor: p.vendor?._id || p.vendor || ''
      });
    } catch (err) { console.error(err); }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckDuplicates = async () => {
    if (!form.name.trim()) {
      feedback.warning('Enter a project name first to scan for potential duplicates.');
      return;
    }
    setCheckingDup(true);
    setDupResult(null);
    try {
      const res = await api.post('/projects/check-duplicates', {
        projectName: form.name,
        projectDescription: form.description,
        latitude: form.latitude ? Number(form.latitude) : undefined,
        longitude: form.longitude ? Number(form.longitude) : undefined,
        excludeId: isEdit ? id : undefined
      });
      setDupResult(res.data?.data || { hasPotentialDuplicate: false, matches: [] });
    } catch {
      setDupResult({ hasPotentialDuplicate: false, matches: [] });
    } finally {
      setCheckingDup(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = {
        ...form,
        approvedBudget: Number(form.approvedBudget),
        amountSpent: Number(form.amountSpent),
        physicalProgress: Number(form.physicalProgress),
        expectedProgress: Number(form.expectedProgress),
        latitude: form.latitude ? Number(form.latitude) : undefined,
        longitude: form.longitude ? Number(form.longitude) : undefined,
        assignedOfficer: form.assignedOfficer || undefined,
        vendor: form.vendor || (isEdit ? null : undefined)
      };
      if (isEdit) await api.put(`/projects/${id}`, data);
      else await api.post('/projects', data);
      feedback.success(isEdit ? 'Project updated successfully.' : 'Project registered successfully.');
      navigate('/projects');
    } catch (err) {
      feedback.error(err.response?.data?.message || 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout light={true}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all cursor-pointer shadow-2xs"
            title="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
              {isEdit ? 'Edit Project' : 'New Project'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
              Enter official project details, state allocations, expenditure numbers, and GPS coordinates.
            </p>
          </div>
        </div>

        {/* Main Form Card */}
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Project ID */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Project ID <span className="text-rose-500">*</span>
              </label>
              <input
                name="projectId"
                value={form.projectId}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                required
                placeholder="GOV-2024-XXX"
              />
            </div>

            {/* Project Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Project Name <span className="text-rose-500">*</span>
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                required
                placeholder="e.g. Smart City Infrastructure Phase 2"
              />
            </div>

            {/* Department */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Department <span className="text-rose-500">*</span>
              </label>
              <input
                name="department"
                value={form.department}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                required
                placeholder="e.g. Ministry of Urban Development"
              />
            </div>

            {/* Project Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Project Type <span className="text-rose-500">*</span>
              </label>
              <select
                name="projectType"
                value={form.projectType}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
              >
                {projectTypes.map(t => (
                  <option key={t} value={t} className="text-slate-900 bg-white">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* State */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                State <span className="text-rose-500">*</span>
              </label>
              <select
                name="state"
                value={form.state}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                required
              >
                <option value="" className="text-slate-400">Select State</option>
                {states.map(s => (
                  <option key={s} value={s} className="text-slate-900 bg-white">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* District */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                District <span className="text-rose-500">*</span>
              </label>
              <input
                name="district"
                value={form.district}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                required
                placeholder="e.g. Pune"
              />
            </div>

            {/* Location */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Location
              </label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                placeholder="e.g. Hinjewadi Phase 3"
              />
            </div>

            {/* Latitude & Longitude */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Latitude
                </label>
                <input
                  name="latitude"
                  value={form.latitude}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  type="number"
                  step="any"
                  placeholder="18.5204"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Longitude
                </label>
                <input
                  name="longitude"
                  value={form.longitude}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                  type="number"
                  step="any"
                  placeholder="73.8567"
                />
              </div>
            </div>

            {/* Approved Budget */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Approved Budget (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                name="approvedBudget"
                value={form.approvedBudget}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                type="number"
                required
                placeholder="e.g. 50000000"
              />
            </div>

            {/* Amount Spent */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Amount Spent (₹)
              </label>
              <input
                name="amountSpent"
                value={form.amountSpent}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                type="number"
                placeholder="0"
              />
            </div>

            {/* Physical Progress */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Physical Progress (%)
              </label>
              <input
                name="physicalProgress"
                value={form.physicalProgress}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                type="number"
                min="0"
                max="100"
                placeholder="0"
              />
            </div>

            {/* Expected Progress */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Expected Progress (%)
              </label>
              <input
                name="expectedProgress"
                value={form.expectedProgress}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all"
                type="number"
                min="0"
                max="100"
                placeholder="0"
              />
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Start Date <span className="text-rose-500">*</span>
              </label>
              <input
                name="startDate"
                value={form.startDate}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                type="date"
                required
              />
            </div>

            {/* Expected Completion */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Expected Completion <span className="text-rose-500">*</span>
              </label>
              <input
                name="expectedCompletion"
                value={form.expectedCompletion}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                type="date"
                required
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
              >
                {statuses.map(s => (
                  <option key={s} value={s} className="text-slate-900 bg-white">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {['admin', 'officer'].includes(user?.role) && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Awarded Vendor / Contractor
                </label>
                <select
                  name="vendor"
                  value={form.vendor}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                >
                  <option value="" className="text-slate-500 bg-white">Unassigned / Tender Stage</option>
                  {vendors.map(v => (
                    <option
                      key={v._id}
                      value={v._id}
                      disabled={Boolean(v.blacklisted || v.isActive === false)}
                      className="text-slate-900 bg-white"
                    >
                      {v.name} ({v.registrationNumber || v.type || 'Vendor'}){v.blacklisted ? ' — Blacklisted (Blocked)' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 font-medium mt-1">
                  Grants awarded contractor portal access and sends contract notification.
                </p>
              </div>
            )}

            {user?.role === 'admin' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Assigned Officer
                </label>
                <select
                  name="assignedOfficer"
                  value={form.assignedOfficer}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer"
                >
                  <option value="" className="text-slate-500 bg-white">Unassigned / Open Officer Pool</option>
                  {officers.map(o => (
                    <option key={o._id} value={o._id} className="text-slate-900 bg-white">
                      {o.name} ({o.department || o.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-300 rounded-xl text-slate-900 text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 transition-all resize-y"
              rows={3}
              placeholder="Provide scope of works, implementing agency notes, or tender milestones..."
            />
          </div>

          {dupResult && (
            <div className={`p-4 rounded-xl border text-xs space-y-2 ${
              dupResult.hasPotentialDuplicate || dupResult.matches?.length > 0
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}>
              <div className="font-bold flex items-center gap-2">
                {dupResult.hasPotentialDuplicate || dupResult.matches?.length > 0 ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Potential Similar / Overlapping Projects Found ({dupResult.matches.length})
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    No Duplicate or Overlapping Work Detected
                  </>
                )}
              </div>
              {dupResult.matches?.map((m, i) => (
                <div key={i} className="bg-white/80 border border-amber-200/70 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                  <span>
                    <strong className="font-mono text-blue-700">{m.projectId || 'MATCH'}</strong> · {m.name} {m.state ? `(${m.state})` : ''}
                  </span>
                  <span className="font-mono font-bold text-amber-700">
                    {m.similarity ? `${Math.round(m.similarity * 100)}% text match` : ''}
                    {m.distanceKm !== null && m.distanceKm !== undefined ? ` · ${m.distanceKm} km` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center flex-wrap gap-3 pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-xs hover:shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : <><Save className="w-4 h-4" /> {isEdit ? 'Update Project' : 'Create Project'}</>}
            </button>
            <button
              type="button"
              onClick={handleCheckDuplicates}
              disabled={checkingDup}
              className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              {checkingDup ? 'Checking AI Similarity...' : 'Check Duplicate Works (AI)'}
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

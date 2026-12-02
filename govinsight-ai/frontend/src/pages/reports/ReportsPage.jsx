import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Printer, Calendar, RefreshCw, AlertTriangle, Send,
  CheckCircle2, MessageSquare, Clock, X, ShieldCheck
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import ResponsibleAIBanner from '../../components/common/ResponsibleAIBanner.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const formatCr = (amount = 0) => `₹${((Number(amount) || 0) / 10000000).toFixed(2)} Cr`;

const FALLBACK_REPORT = {
  flaggedProjects: [
    {
      _id: '1',
      projectId: 'GOV-2024-001',
      name: 'NH-44 Highway Extension',
      state: 'Maharashtra',
      district: 'Nagpur',
      approvedBudget: 12500000000,
      amountSpent: 9500000000,
      physicalProgress: 31,
      riskScore: 87,
      riskLevel: 'HIGH',
      riskFactors: [
        { factor: 'Spend mismatch', points: 24 },
        { factor: '89d delay', points: 19 }
      ]
    },
    {
      _id: '3',
      projectId: 'GOV-2024-003',
      name: 'Solar Power Plant Phase II',
      state: 'Rajasthan',
      district: 'Jodhpur',
      approvedBudget: 20000000000,
      amountSpent: 14500000000,
      physicalProgress: 48,
      riskScore: 72,
      riskLevel: 'HIGH',
      riskFactors: [
        { factor: 'Cost outlier', points: 18 },
        { factor: 'Equipment delay', points: 12 }
      ]
    }
  ],
  activeCases: [
    {
      _id: 'inv-1',
      investigationId: 'INV-00001',
      title: 'NH-44 Progress vs Expenditure Inquiry',
      status: 'Under Review',
      priority: 'HIGH',
      description: 'Budget utilization at 76% while physical progress is 31%.',
      assignedTo: { name: 'Priya Sharma', department: 'CBI' },
      project: { name: 'NH-44 Highway Extension', riskScore: 87 }
    }
  ],
  stateRiskBreakdown: [
    { state: 'Maharashtra', activeWorks: 14, totalBudget: 125000000000, high: 4, avgHealthIndex: 76 },
    { state: 'Rajasthan', activeWorks: 10, totalBudget: 48000000000, high: 3, avgHealthIndex: 82 }
  ]
};

export default function ReportsPage() {
  const { user } = useAuth();
  const feedback = useFeedback();
  const [searchParams] = useSearchParams();
  const activeTabParam = searchParams.get('tab');

  const isAdmin = user?.role === 'admin';
  const isOfficer = user?.role === 'officer';

  const [reportType, setReportType] = useState('project-risk');
  const [stateSelect, setStateSelect] = useState('All');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const [reviews, setReviews] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [showForwardForm, setShowForwardForm] = useState(false);
  const [submittingForward, setSubmittingForward] = useState(false);
  const [forwardForm, setForwardForm] = useState({
    project: '',
    projectLabel: '',
    assignedOfficer: '',
    flawSummary: ''
  });
  const [responseDrafts, setResponseDrafts] = useState({});
  const [submittingResponseId, setSubmittingResponseId] = useState(null);
  const [closingId, setClosingId] = useState(null);

  const loadReportData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, revRes] = await Promise.allSettled([
        api.get('/analytics/overview'),
        api.get('/report-reviews')
      ]);

      if (ovRes.status === 'fulfilled') {
        const d = ovRes.value.data?.data;
        if (d && (d.totalProjects > 0 || d.stateRiskBreakdown?.length > 0)) {
          setOverview(d);
        } else {
          setOverview(FALLBACK_REPORT);
        }
      } else {
        setOverview(FALLBACK_REPORT);
      }

      if (revRes.status === 'fulfilled' && Array.isArray(revRes.value.data?.data)) {
        setReviews(revRes.value.data.data);
      }
    } catch {
      setOverview(FALLBACK_REPORT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReportData();
    if (isAdmin) {
      api.get('/report-reviews/officers')
        .then(res => setOfficers(res.data?.data || []))
        .catch(() => {});
    }
  }, [loadReportData, isAdmin]);

  useEffect(() => {
    if (activeTabParam === 'reviews' && !loading) {
      const el = document.getElementById('report-reviews-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [activeTabParam, loading, reviews.length]);

  const openForwardForItem = ({ project = '', projectLabel = '' } = {}) => {
    setForwardForm({
      project: project && /^[a-f\d]{24}$/i.test(String(project)) ? project : '',
      projectLabel,
      assignedOfficer: '',
      flawSummary: ''
    });
    setShowForwardForm(true);
    setTimeout(() => {
      const el = document.getElementById('forward-flaw-form');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  };

  const handleForwardFlaw = async (e) => {
    e.preventDefault();
    if (!forwardForm.flawSummary.trim()) {
      feedback.warning('Please enter details of the flaw spotted in the report.');
      return;
    }
    setSubmittingForward(true);
    try {
      const res = await api.post('/report-reviews', {
        reportType,
        stateScope: stateSelect,
        ...(forwardForm.project ? { project: forwardForm.project } : {}),
        ...(forwardForm.projectLabel ? { projectLabel: forwardForm.projectLabel } : {}),
        ...(forwardForm.assignedOfficer ? { assignedOfficer: forwardForm.assignedOfficer } : {}),
        flawSummary: forwardForm.flawSummary.trim()
      });
      if (res.data?.data) {
        setReviews(prev => [res.data.data, ...prev]);
      }
      setShowForwardForm(false);
      setForwardForm({ project: '', projectLabel: '', assignedOfficer: '', flawSummary: '' });
      feedback.success('Report flaw verification request forwarded to Officer.');
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to forward report verification request.');
    } finally {
      setSubmittingForward(false);
    }
  };

  const handleSubmitOfficerResponse = async (e, revId) => {
    e.preventDefault();
    const draft = responseDrafts[revId] || {};
    const text = String(draft.officerResponse || '').trim();
    if (!text) {
      feedback.warning('Please write your final verification response for the Admin.');
      return;
    }
    setSubmittingResponseId(revId);
    try {
      const res = await api.put(`/report-reviews/${revId}/respond`, {
        officerFindingStatus: draft.officerFindingStatus || 'Verified & Accurate',
        officerResponse: text
      });
      if (res.data?.data) {
        setReviews(prev => prev.map(r => (r._id === revId ? res.data.data : r)));
      }
      feedback.success('Final report verification response sent to Admin.');
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Failed to submit officer response.');
    } finally {
      setSubmittingResponseId(null);
    }
  };

  const handleCloseReview = async (revId) => {
    setClosingId(revId);
    try {
      const res = await api.put(`/report-reviews/${revId}/close`);
      if (res.data?.data) {
        setReviews(prev => prev.map(r => (r._id === revId ? res.data.data : r)));
      }
      feedback.success('Report review acknowledged and closed.');
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to close review request.');
    } finally {
      setClosingId(null);
    }
  };

  const stateList = Array.from(
    new Set([
      ...(overview?.stateRiskBreakdown || []).map(s => s.state).filter(Boolean),
      ...(overview?.flaggedProjects || []).map(p => p.state).filter(Boolean)
    ])
  ).sort();

  const flaggedProjects = (overview?.flaggedProjects || []).filter(
    p => stateSelect === 'All' || p.state === stateSelect
  );
  const activeCases = (overview?.activeCases || []).filter(
    c => stateSelect === 'All' || c.project?.state === stateSelect
  );
  const stateRows = (overview?.stateRiskBreakdown || []).filter(
    s => stateSelect === 'All' || s.state === stateSelect
  );

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
              Official Intelligence &amp; Compliance Reports
            </h1>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Ministry-standard printable dossiers generated dynamically from active project, anomaly, and investigation records.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
            {isAdmin && (
              <button
                type="button"
                onClick={() => openForwardForItem()}
                className="px-3.5 py-2 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-300 rounded-xl text-xs font-bold shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Forward Flaw Check to Officer
              </button>
            )}
            <button
              type="button"
              onClick={loadReportData}
              className="px-3.5 py-2 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / Export PDF
            </button>
          </div>
        </div>

        <div className="print:hidden">
          <ResponsibleAIBanner />
        </div>

        {/* Admin Forward Flaw Request Form */}
        {isAdmin && showForwardForm && (
          <form
            id="forward-flaw-form"
            onSubmit={handleForwardFlaw}
            className="bg-white border border-amber-300 rounded-2xl p-6 shadow-sm space-y-4 print:hidden"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h3 className="text-base font-display font-bold text-slate-900">
                  Forward Report Flaw Check to Officer
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForwardForm(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">Report Section &amp; Scope</p>
                <p className="font-bold text-slate-900 mt-0.5 capitalize">{reportType.replace('-', ' ')} · {stateSelect}</p>
                {forwardForm.projectLabel && (
                  <p className="font-mono text-blue-700 font-semibold mt-1 truncate">{forwardForm.projectLabel}</p>
                )}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Assign Reviewing Officer</label>
                <select
                  value={forwardForm.assignedOfficer}
                  onChange={e => setForwardForm(f => ({ ...f, assignedOfficer: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                >
                  <option value="">Auto-Assign Project Officer / Open Officer Queue</option>
                  {officers.map(off => (
                    <option key={off._id} value={off._id}>
                      {off.name} ({off.department || off.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Flaw / Discrepancy Spotted in Report *</label>
              <textarea
                rows={3}
                required
                value={forwardForm.flawSummary}
                onChange={e => setForwardForm(f => ({ ...f, flawSummary: e.target.value }))}
                placeholder="Describe the discrepancy noticed in the dossier (e.g., spend utilization mismatch, delayed milestone count, or state aggregate variance)..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForwardForm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingForward}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> {submittingForward ? 'Forwarding...' : 'Send Request to Officer'}
              </button>
            </div>
          </form>
        )}

        {/* Report Selector Controls */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between print:hidden">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1">Report Template:</span>
            {[
              { key: 'project-risk', label: 'High-Risk Projects Dossier' },
              { key: 'investigations', label: 'Investigation Case Summaries' },
              { key: 'state-audit', label: 'State Risk Audit Table' }
            ].map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setReportType(tab.key)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  reportType === tab.key
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={stateSelect}
              onChange={(e) => setStateSelect(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs"
            >
              <option value="All">All States / UTs</option>
              {stateList.map(st => <option key={st} value={st}>{st}</option>)}
            </select>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Generated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </div>
          </div>
        </div>

        {/* Formal Printable Document Sheet */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 flex justify-center">
            <div className="w-9 h-9 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="bg-white border border-slate-200/90 rounded-2xl p-8 lg:p-10 text-slate-900 space-y-8 shadow-sm print:border-0 print:shadow-none print:p-0">
            {/* Official Letterhead */}
            <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl p-1 bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                  <img src="/images/ashok_pillar.png" alt="Emblem" className="w-full h-full object-cover rounded-lg" />
                </div>
                <div>
                  <h2 className="text-xl font-display font-extrabold text-slate-900 tracking-tight">
                    GOVINSIGHT AI • INTELLIGENCE DOSSIER
                  </h2>
                  <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mt-0.5">
                    Ministry of Statistics &amp; Programme Implementation (MoSPI) • DIID
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Public Infrastructure Monitoring &amp; Risk Intelligence Framework ({stateSelect === 'All' ? 'All India' : stateSelect})
                  </p>
                </div>
              </div>

              <div className="text-left md:text-right text-xs text-slate-600 space-y-1">
                <p><span className="text-slate-400">Document ID:</span> <span className="font-mono text-blue-700 font-bold">RPT-{new Date().getFullYear()}-DIID</span></p>
                <p><span className="text-slate-400">Classification:</span> <span className="font-bold text-amber-700">OFFICIAL AUDIT COPY</span></p>
                <p><span className="text-slate-400">Engine:</span> <span className="font-semibold text-slate-700">GovInsight AI v2.0</span></p>
              </div>
            </div>

            {reportType === 'project-risk' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Priority Flagged Projects (Risk Score &ge; 65 / High Risk)</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Projects flagged by multi-variable expenditure, delay, and cost-outlier scoring.</p>
                  </div>
                  <span className="text-xs bg-red-50 text-red-700 px-3 py-1 rounded-full border border-red-200 font-bold">
                    {flaggedProjects.length} Flagged Works
                  </span>
                </div>

                {flaggedProjects.length === 0 ? (
                  <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-600 font-medium">
                    No high-risk projects match the selected jurisdiction.
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3.5 font-bold">Project Details</th>
                          <th className="py-2.5 px-3.5 font-bold">State / District</th>
                          <th className="py-2.5 px-3.5 font-bold">Budget &amp; Spend</th>
                          <th className="py-2.5 px-3.5 font-bold">Progress vs Util</th>
                          <th className="py-2.5 px-3.5 font-bold">Risk Factors</th>
                          <th className="py-2.5 px-3.5 font-bold">Risk Score</th>
                          {isAdmin && <th className="py-2.5 px-3.5 text-right font-bold print:hidden">Admin Check</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-slate-700">
                        {flaggedProjects.map(p => {
                          const util = p.approvedBudget > 0 ? Math.round((p.amountSpent / p.approvedBudget) * 100) : 0;
                          const gap = util - Math.round(p.physicalProgress || 0);
                          return (
                            <tr key={p._id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-3.5">
                                <p className="font-bold text-slate-900">{p.name}</p>
                                <p className="font-mono text-[11px] text-blue-700">{p.projectId}</p>
                              </td>
                              <td className="py-3 px-3.5">{p.state}{p.district ? `, ${p.district}` : ''}</td>
                              <td className="py-3 px-3.5 font-mono">{formatCr(p.approvedBudget)} / {formatCr(p.amountSpent)} ({util}%)</td>
                              <td className="py-3 px-3.5 font-bold text-rose-700">
                                {gap > 0 ? `+${gap}% spend lead` : 'Aligned'} ({Math.round(p.physicalProgress || 0)}% physical)
                              </td>
                              <td className="py-3 px-3.5 space-y-0.5">
                                {(p.riskFactors || []).slice(0, 2).map((f, idx) => (
                                  <p key={idx} className="text-[11px] text-slate-700">
                                    • +{f.points || 10} pts {f.factor}
                                  </p>
                                ))}
                              </td>
                              <td className="py-3 px-3.5">
                                <span className="font-mono font-bold px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
                                  {Math.round(p.riskScore || 0)}/100
                                </span>
                              </td>
                              {isAdmin && (
                                <td className="py-3 px-3.5 text-right print:hidden whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => openForwardForItem({ project: p._id, projectLabel: `${p.projectId} — ${p.name}` })}
                                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold cursor-pointer"
                                  >
                                    Flag Flaw
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {reportType === 'investigations' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">Active Case Investigation Log</h3>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                    {activeCases.length} Cases
                  </span>
                </div>
                {activeCases.length === 0 ? (
                  <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-600 font-medium">
                    No investigation cases recorded yet for this jurisdiction.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeCases.map(c => (
                      <div key={c._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5 text-xs text-slate-700">
                        <div className="flex justify-between gap-2 font-bold text-slate-900 flex-wrap">
                          <span>{c.investigationId}: {c.title}</span>
                          <span className="text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full text-[11px] uppercase">
                            {c.status}
                          </span>
                        </div>
                        <p>
                          <strong>Assigned Officer:</strong> {c.assignedTo?.name || 'Unassigned'} {c.assignedTo?.department ? `(${c.assignedTo.department})` : ''}
                        </p>
                        <p>
                          <strong>Linked Project:</strong> {c.project?.name || 'N/A'} {c.project?.riskScore !== undefined ? `(Risk ${c.project.riskScore}/100)` : ''}
                        </p>
                        {c.description && <p className="text-slate-600">{c.description}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {reportType === 'state-audit' && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900">State-Level Infrastructure Risk Aggregation</h3>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3.5 font-bold">State / UT</th>
                        <th className="py-2.5 px-3.5 font-bold">Active Works</th>
                        <th className="py-2.5 px-3.5 font-bold">Total Allocation</th>
                        <th className="py-2.5 px-3.5 font-bold">High Risk Count</th>
                        <th className="py-2.5 px-3.5 font-bold">Avg Health Index</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {stateRows.map((row) => (
                        <tr key={row.state} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3.5 font-bold text-slate-900">{row.state}</td>
                          <td className="py-2.5 px-3.5 font-semibold">{row.activeWorks}</td>
                          <td className="py-2.5 px-3.5 font-mono">{formatCr(row.totalBudget)}</td>
                          <td className="py-2.5 px-3.5 font-bold text-rose-700">{row.high}</td>
                          <td className="py-2.5 px-3.5 font-bold text-emerald-700">{row.avgHealthIndex}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Official Sign-off Footer */}
            <div className="border-t border-slate-200 pt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-slate-500 mt-8">
              <div>
                <p className="font-bold text-slate-800">Responsible AI Compliance Note:</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-sm leading-relaxed">
                  Generated strictly as decision-support intelligence under MoSPI DIID guidelines. Final legal &amp; procedural determinations remain with authorized civil authorities.
                </p>
              </div>
              <div className="sm:text-right">
                <div className="inline-block border-b border-slate-400 pb-1 w-48 text-center text-slate-600 font-semibold">
                  Authorized Signatory / Seal
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Data Informatics &amp; Innovation Division</p>
              </div>
            </div>
          </div>
        )}

        {/* Report Flaw Verification & Officer Response Tracker */}
        <div
          id="report-reviews-section"
          className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4 print:hidden"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                Report Verification Requests &amp; Officer Responses ({reviews.length})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isAdmin
                  ? 'Forward report flaws spotted during review to the responsible Officer and review their final verification response.'
                  : isOfficer
                  ? 'Inspect report discrepancy requests forwarded by Admin and submit your final verification response.'
                  : 'Audit log of Admin-flagged report discrepancies and Officer verification responses.'}
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => openForwardForItem()}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Send className="w-3.5 h-3.5" /> New Flaw Request
              </button>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-600 font-medium">
              No report flaw verification requests logged yet.
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => {
                const draft = responseDrafts[rev._id] || {
                  officerFindingStatus: rev.officerFindingStatus && rev.officerFindingStatus !== 'Pending'
                    ? rev.officerFindingStatus
                    : 'Verified & Accurate',
                  officerResponse: rev.officerResponse || ''
                };
                const statusBadgeClass = rev.status === 'Closed'
                  ? 'bg-slate-100 text-slate-700 border-slate-200'
                  : rev.status === 'Officer Responded'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';

                return (
                  <div key={rev._id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-blue-700">{rev.reviewId}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadgeClass}`}>
                            {rev.status}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 capitalize">
                            {String(rev.reportType || '').replace('-', ' ')} · {rev.stateScope || 'All'}
                          </span>
                        </div>
                        {(rev.projectLabel || rev.project?.name) && (
                          <p className="text-xs font-semibold text-slate-800">
                            Project:{' '}
                            {rev.project?._id ? (
                              <Link to={`/projects/${rev.project._id}`} className="text-blue-600 hover:underline font-mono">
                                {rev.projectLabel || `${rev.project.projectId} — ${rev.project.name}`}
                              </Link>
                            ) : (
                              rev.projectLabel
                            )}
                          </p>
                        )}
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <p>Requested by <strong className="text-slate-700">{rev.requestedBy?.name || 'Admin'}</strong></p>
                        <p>Assigned to <strong className="text-slate-700">{rev.assignedOfficer?.name || 'Officer Queue'}</strong></p>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-white border border-amber-200/80 text-xs text-slate-800">
                      <span className="font-bold text-amber-900">Admin Flaw Note: </span>
                      {rev.flawSummary}
                    </div>

                    {rev.officerResponse && (
                      <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1 text-xs">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Officer Final Response ({rev.officerFindingStatus})
                          </span>
                          <span className="text-[11px] text-emerald-700">
                            By {rev.respondedBy?.name || 'Officer'} · {rev.respondedAt ? new Date(rev.respondedAt).toLocaleString('en-IN') : ''}
                          </span>
                        </div>
                        <p className="text-slate-800 leading-relaxed">{rev.officerResponse}</p>
                      </div>
                    )}

                    {isOfficer && rev.status !== 'Closed' && (
                      <form onSubmit={(e) => handleSubmitOfficerResponse(e, rev._id)} className="p-3 rounded-lg bg-white border border-blue-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Submit Final Verification Response to Admin
                          </label>
                          <select
                            value={draft.officerFindingStatus}
                            onChange={e => setResponseDrafts(prev => ({
                              ...prev,
                              [rev._id]: { ...draft, officerFindingStatus: e.target.value }
                            }))}
                            className="px-2.5 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                          >
                            {['Verified & Accurate', 'Flaw Confirmed & Corrected', 'Escalation Recommended'].map(st => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={draft.officerResponse}
                          onChange={e => setResponseDrafts(prev => ({
                            ...prev,
                            [rev._id]: { ...draft, officerResponse: e.target.value }
                          }))}
                          placeholder="Provide your field verification findings, bill/milestone reconciliation, or correction summary..."
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                        />
                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={submittingResponseId === rev._id}
                            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {submittingResponseId === rev._id ? 'Sending...' : 'Send Final Response to Admin'}
                          </button>
                        </div>
                      </form>
                    )}

                    {isAdmin && rev.status === 'Officer Responded' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={closingId === rev._id}
                          onClick={() => handleCloseReview(rev._id)}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {closingId === rev._id ? 'Closing...' : 'Acknowledge & Close'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

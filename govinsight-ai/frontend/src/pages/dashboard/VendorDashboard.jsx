import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Building2, FolderOpen, IndianRupee, CheckCircle2, Clock,
  FileSearch, Upload, Plus, RefreshCw, AlertTriangle, ArrowUpRight,
  Receipt, X, ShieldCheck
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const formatCr = (amount = 0) => `₹${((Number(amount) || 0) / 10000000).toFixed(1)} Cr`;

const FALLBACK_VENDOR_DATA = {
  vendor: {
    _id: 'v1',
    name: 'Bharat Infra Pvt Ltd',
    registrationNumber: 'INFRA-MH-2019-4421',
    type: 'Construction',
    state: 'Maharashtra',
    contactPerson: 'Vikram Singh',
    email: 'vendor@govinsight.in',
    performanceRating: 3.2,
    riskScore: 68,
    riskLevel: 'HIGH',
    blacklisted: false
  },
  totalProjects: 3,
  delayedCount: 1,
  highRiskCount: 1,
  totalContractValue: 38500000000,
  totalDisbursed: 24200000000,
  pendingClaimsAmount: 1500000000,
  avgProgress: 40,
  projects: [
    {
      _id: '1',
      projectId: 'GOV-2024-001',
      name: 'NH-44 Highway Extension',
      department: 'NHAI',
      state: 'Maharashtra',
      district: 'Nagpur',
      approvedBudget: 12500000000,
      amountSpent: 9500000000,
      physicalProgress: 31,
      status: 'Delayed',
      riskScore: 87,
      riskLevel: 'HIGH'
    },
    {
      _id: '5',
      projectId: 'GOV-2024-005',
      name: 'Rural Road Connectivity (PMGSY)',
      department: 'PMGSY',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      approvedBudget: 6000000000,
      amountSpent: 5200000000,
      physicalProgress: 40,
      status: 'In Progress',
      riskScore: 65,
      riskLevel: 'MEDIUM'
    },
    {
      _id: '10',
      projectId: 'GOV-2024-010',
      name: 'Affordable Housing Scheme (PMAY)',
      department: 'PMAY',
      state: 'Gujarat',
      district: 'Ahmedabad',
      approvedBudget: 20000000000,
      amountSpent: 9500000000,
      physicalProgress: 50,
      status: 'In Progress',
      riskScore: 32,
      riskLevel: 'LOW'
    }
  ],
  payments: [
    {
      _id: 'pay1',
      invoiceNumber: 'INV-BI-2024-071',
      project: { _id: '1', projectId: 'GOV-2024-001', name: 'NH-44 Highway Extension' },
      amount: 1500000000,
      paymentMode: 'Bank Transfer',
      date: '2024-08-05',
      purpose: 'Asphalt Batch Plant & Surface Claim RA-5',
      status: 'Pending'
    },
    {
      _id: 'pay2',
      invoiceNumber: 'INV-BI-2024-059',
      project: { _id: '10', projectId: 'GOV-2024-010', name: 'Affordable Housing Scheme (PMAY)' },
      amount: 4800000000,
      paymentMode: 'RTGS',
      date: '2024-06-18',
      purpose: 'PMAY Towers A-D Structural Steel Tranche',
      status: 'Processed'
    },
    {
      _id: 'pay3',
      invoiceNumber: 'INV-BI-2024-033',
      project: { _id: '5', projectId: 'GOV-2024-005', name: 'Rural Road Connectivity (PMGSY)' },
      amount: 3100000000,
      paymentMode: 'NEFT',
      date: '2024-03-11',
      purpose: 'GSB Aggregate Supply & Grading Settlement',
      status: 'Approved'
    }
  ],
  milestones: [
    {
      _id: 'ms1',
      title: 'Sub-Base Compaction & Culvert Works',
      project: { projectId: 'GOV-2024-001', name: 'NH-44 Highway Extension' },
      expectedDate: '2024-02-15',
      progress: 45,
      status: 'Delayed'
    },
    {
      _id: 'ms2',
      title: 'Blacktopping & Shoulder Drainage',
      project: { projectId: 'GOV-2024-005', name: 'Rural Road Connectivity (PMGSY)' },
      expectedDate: '2024-11-30',
      progress: 40,
      status: 'In Progress'
    },
    {
      _id: 'ms3',
      title: 'Structural Superstructure Towers A–D',
      project: { projectId: 'GOV-2024-010', name: 'Affordable Housing Scheme (PMAY)' },
      expectedDate: '2025-03-31',
      progress: 62,
      status: 'In Progress'
    }
  ],
  documents: []
};

const PAYMENT_STATUS_BADGE = {
  Processed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Approved: 'bg-blue-50 text-blue-700 border-blue-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200'
};

const STATUS_BADGE = {
  Delayed: 'bg-red-50 text-red-700 border-red-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Planned: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200'
};

const REVIEW_BADGE = {
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Flagged: 'bg-amber-50 text-amber-800 border-amber-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Pending: 'bg-slate-100 text-slate-700 border-slate-200'
};

export default function VendorDashboard() {
  const { user } = useAuth();
  const feedback = useFeedback();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [claimForm, setClaimForm] = useState({
    project: '',
    amountCr: '',
    invoiceNumber: '',
    paymentMode: 'RTGS',
    purpose: ''
  });

  useEffect(() => {
    loadVendorDashboard();
  }, []);

  const loadVendorDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/vendor');
      const d = res.data?.data;
      if (d) {
        setData(d);
        if (d.projects?.length > 0 && !claimForm.project) {
          setClaimForm(prev => ({ ...prev, project: d.projects[0]._id }));
        }
      } else {
        setData(FALLBACK_VENDOR_DATA);
      }
    } catch {
      setData(FALLBACK_VENDOR_DATA);
      setClaimForm(prev => ({ ...prev, project: prev.project || FALLBACK_VENDOR_DATA.projects[0]._id }));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (!claimForm.project || !claimForm.amountCr || !claimForm.purpose.trim()) {
      feedback.warning('Please select a contract, enter claim amount, and specify bill purpose.');
      return;
    }

    setSubmittingClaim(true);
    try {
      const amountRs = Math.round(Number(claimForm.amountCr) * 10000000);
      await api.post('/payments', {
        project: claimForm.project,
        amount: amountRs,
        date: new Date().toISOString(),
        invoiceNumber: claimForm.invoiceNumber.trim() || `INV-VND-${Date.now().toString().slice(-5)}`,
        paymentMode: claimForm.paymentMode,
        purpose: claimForm.purpose.trim()
      });
      setShowClaimModal(false);
      setClaimForm(prev => ({ ...prev, amountCr: '', invoiceNumber: '', purpose: '' }));
      feedback.success('Invoice claim submitted cleanly with Pending verification status.');
      await loadVendorDashboard();
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to submit invoice claim right now.');
    } finally {
      setSubmittingClaim(false);
    }
  };

  if (loading || !data) {
    return (
      <DashboardLayout light={true}>
        <div className="flex items-center justify-center h-64">
          <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  const vendorInfo = data.vendor || {};
  const projects = data.projects || [];
  const payments = data.payments || [];
  const milestones = data.milestones || [];
  const documents = data.documents || [];

  const chartData = projects.slice(0, 6).map(p => ({
    name: (p.name || p.projectId || 'Contract').length > 18 ? `${(p.name || p.projectId).slice(0, 17)}…` : (p.name || p.projectId),
    progress: Math.round(p.physicalProgress || 0),
    utilization: p.approvedBudget > 0 ? Math.round(((p.amountSpent || 0) / p.approvedBudget) * 100) : 0
  }));

  const realizationPct = data.totalContractValue > 0
    ? Math.round((data.totalDisbursed / data.totalContractValue) * 100)
    : 0;

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
                {vendorInfo.name || user?.department || 'Vendor Contractor Portal'}
              </h1>
            </div>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Awarded public contracts, milestone deliverables, RA bill disbursements, and AI verification status.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={loadVendorDashboard}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <Link
              to="/documents"
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-blue-600" /> Upload Bill / UC
            </Link>
            <button
              type="button"
              disabled={projects.length === 0}
              onClick={() => {
                setClaimForm(prev => ({ ...prev, project: prev.project || projects[0]?._id || '' }));
                setShowClaimModal(true);
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Submit Invoice Claim
            </button>
          </div>
        </div>

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: FolderOpen,
              label: 'Awarded Contracts',
              value: data.totalProjects,
              sub: `${data.delayedCount || 0} delayed • ${data.highRiskCount || 0} flagged`,
              color: 'from-blue-500 to-cyan-500'
            },
            {
              icon: Building2,
              label: 'Total Sanctioned Value',
              value: formatCr(data.totalContractValue),
              sub: `${vendorInfo.type || 'Infrastructure'} · ${vendorInfo.state || 'Pan-India'}`,
              color: 'from-emerald-500 to-teal-500'
            },
            {
              icon: IndianRupee,
              label: 'Funds Disbursed',
              value: formatCr(data.totalDisbursed),
              sub: `${realizationPct}% realized · ${formatCr(data.pendingClaimsAmount)} pending`,
              color: 'from-indigo-500 to-violet-500'
            },
            {
              icon: CheckCircle2,
              label: 'Avg Physical Progress',
              value: `${data.avgProgress || 0}%`,
              sub: `Performance Rating: ★ ${vendorInfo.performanceRating || '4.0'}/5.0`,
              color: 'from-amber-500 to-orange-500'
            }
          ].map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs"
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-sm mb-3.5`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <p className="text-2xl font-display font-extrabold text-slate-900">{stat.value}</p>
              <p className="text-xs font-bold text-slate-700 mt-0.5">{stat.label}</p>
              <p className="text-[11px] font-medium text-slate-500 mt-1 truncate">{stat.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Chart & Milestones */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900">Contract Execution vs Utilization (%)</h3>
                <p className="text-xs text-slate-500">Compare certified physical progress against disbursed billing percentage.</p>
              </div>
            </div>
            {chartData.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center bg-slate-50 rounded-xl border border-slate-200 text-xs font-medium text-slate-500">
                No awarded contract telemetry available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" stroke="#CBD5E1" fontSize={11} tick={{ fill: '#475569', fontWeight: 600 }} />
                  <YAxis stroke="#CBD5E1" fontSize={11} tick={{ fill: '#475569' }} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)' }}
                    labelStyle={{ color: '#0F172A', fontWeight: 700, fontSize: '12px' }}
                    itemStyle={{ fontWeight: 600, fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 600 }} />
                  <Bar dataKey="progress" name="Physical Progress %" fill="#2563EB" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="utilization" name="Fund Utilization %" fill="#F59E0B" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600" /> Key Milestones
              </h3>
              <span className="text-[11px] font-bold text-slate-500">{milestones.length} Tracked</span>
            </div>
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[250px] pr-1">
              {milestones.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No milestones recorded yet for awarded works.</p>
              ) : (
                milestones.map((m) => (
                  <div key={m._id} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 leading-snug">{m.title}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${STATUS_BADGE[m.status] || STATUS_BADGE['In Progress']}`}>
                        {m.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-medium truncate">
                      {m.project?.projectId || ''} · Due {m.expectedDate ? new Date(m.expectedDate).toLocaleDateString('en-IN') : 'TBD'}
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.round(m.progress || 0)}%` }} />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">{Math.round(m.progress || 0)}%</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Awarded Contracts Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-lg font-display font-bold text-slate-900">My Awarded Contracts</h3>
              <p className="text-xs text-slate-500">Click a contract to inspect engineering milestones, disbursements, and AI compliance alerts.</p>
            </div>
            <Link to="/projects" className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1">
              Open Full Contract List <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="p-10 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-600">
              No government contracts are currently assigned to {vendorInfo.name || 'your vendor account'}.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-bold">Contract</th>
                    <th className="py-3 px-4 font-bold">Department &amp; State</th>
                    <th className="py-3 px-4 font-bold">Sanctioned Value</th>
                    <th className="py-3 px-4 font-bold">Physical Progress</th>
                    <th className="py-3 px-4 font-bold">Compliance</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <Link to={`/projects/${p._id}`} className="text-slate-900 hover:text-blue-700 font-bold text-xs sm:text-sm block">
                          {p.name}
                        </Link>
                        <span className="font-mono text-[11px] font-semibold text-blue-700">{p.projectId}</span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                        {p.department} · {p.state}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                        {formatCr(p.approvedBudget)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.round(p.physicalProgress || 0)}%` }} />
                          </div>
                          <span className="text-xs font-bold text-slate-700 tabular-nums">{Math.round(p.physicalProgress || 0)}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          p.riskLevel === 'HIGH' || p.riskLevel === 'CRITICAL'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : p.riskLevel === 'MEDIUM'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {Math.round(p.riskScore || 0)}/100 ({p.riskLevel || 'LOW'})
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[p.status] || STATUS_BADGE['In Progress']}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link to={`/projects/${p._id}`} className="text-blue-600 hover:text-blue-800 text-xs font-bold">
                          Inspect →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Payments Ledger & Submitted Verification Documents */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Payments & Invoice Claims */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" /> RA Bills &amp; Payment Claims ({payments.length})
              </h3>
              <button
                type="button"
                disabled={projects.length === 0}
                onClick={() => setShowClaimModal(true)}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer disabled:opacity-40"
              >
                + New Claim
              </button>
            </div>
            {payments.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center bg-slate-50 rounded-xl border border-slate-200">
                No payment claims submitted yet.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {payments.map((pay) => (
                  <div key={pay._id} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{pay.purpose}</p>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        <span className="font-mono font-bold text-blue-700">{pay.invoiceNumber || 'RA-BILL'}</span> · {pay.project?.name || 'Contract'} · {pay.paymentMode}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-mono font-extrabold text-slate-900">{formatCr(pay.amount)}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${PAYMENT_STATUS_BADGE[pay.status] || PAYMENT_STATUS_BADGE.Pending}`}>
                        {pay.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submitted Compliance & Sanction Documents */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                <FileSearch className="w-4 h-4 text-blue-600" /> Submitted Bills &amp; Certificates ({documents.length})
              </h3>
              <Link to="/documents" className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1">
                Upload Document <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {documents.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-medium text-slate-600">
                  Upload RA invoices, BOQs, or Utilization Certificates to run automated OCR verification.
                </p>
                <Link to="/documents" className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold">
                  <Upload className="w-3.5 h-3.5" /> Open Document Verifier
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {documents.map((doc) => (
                  <div key={doc._id} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{doc.originalName || doc.fileName}</p>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        {doc.documentType} · {doc.project?.projectId || 'General'} · OCR: {doc.ocrStatus}
                      </p>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold border ${REVIEW_BADGE[doc.reviewStatus] || REVIEW_BADGE.Pending}`}>
                      {doc.reviewStatus || 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Submit Invoice Claim Modal */}
      {showClaimModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowClaimModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-display font-bold text-slate-900">Submit RA Invoice / Payment Claim</h3>
              <button
                type="button"
                onClick={() => setShowClaimModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitClaim} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Awarded Contract *</label>
                <select
                  required
                  value={claimForm.project}
                  onChange={e => setClaimForm(f => ({ ...f, project: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                >
                  {projects.map(p => (
                    <option key={p._id} value={p._id}>{p.projectId} — {p.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Claim Amount (₹ Cr) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={claimForm.amountCr}
                    onChange={e => setClaimForm(f => ({ ...f, amountCr: e.target.value }))}
                    placeholder="e.g. 12.5"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Payment Mode</label>
                  <select
                    value={claimForm.paymentMode}
                    onChange={e => setClaimForm(f => ({ ...f, paymentMode: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  >
                    {['RTGS', 'NEFT', 'Bank Transfer', 'Cheque', 'Other'].map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Invoice Number</label>
                <input
                  value={claimForm.invoiceNumber}
                  onChange={e => setClaimForm(f => ({ ...f, invoiceNumber: e.target.value }))}
                  placeholder="e.g. INV-BI-2025-014"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Milestone / Billing Purpose *</label>
                <input
                  required
                  value={claimForm.purpose}
                  onChange={e => setClaimForm(f => ({ ...f, purpose: e.target.value }))}
                  placeholder="e.g. Culvert & Earthwork Tranche VI"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                Submitted claims remain <strong className="text-slate-700">Pending</strong> until verified by the assigned Department Officer.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClaim}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                >
                  {submittingClaim ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

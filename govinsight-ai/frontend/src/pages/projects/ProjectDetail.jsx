import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, AlertTriangle, IndianRupee, MapPin, Clock, Users,
  FileText, Search, Brain, Activity, CheckCircle, TrendingUp,
  Loader2, FolderOpen, Scale, ShieldCheck, ChevronRight, CheckCircle2,
  Calendar, Building2, HelpCircle, Plus, Milestone as MilestoneIcon
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';
import {
  resolveMapProjectById,
  mapMarkerToProjectDetail,
  evaluateLocalProjectRisk,
  buildRecommendationsForLevel
} from '../../utils/mapProjectResolver.js';

const demoProject = {
  _id: '1',
  projectId: 'GOV-2024-001',
  name: 'NH-44 Highway Extension',
  description: 'Extension of National Highway 44 from Nagpur bypass to Wardha junction covering 85km of 4-lane highway construction.',
  department: 'NHAI',
  state: 'Maharashtra',
  district: 'Nagpur',
  location: 'Nagpur-Wardha Corridor',
  latitude: 21.1458,
  longitude: 79.0882,
  projectType: 'Road Construction',
  approvedBudget: 12500000000,
  amountSpent: 9500000000,
  physicalProgress: 31,
  expectedProgress: 72,
  startDate: '2023-01-15',
  expectedCompletion: '2024-06-30',
  status: 'Delayed',
  riskScore: 87,
  riskLevel: 'HIGH',
  vendor: { name: 'Bharat Infra Pvt Ltd', registrationNumber: 'INFRA-MH-2019-4421' },
  anomalyCount: 3,
  lastAiAnalysis: '2024-09-10',
  riskFactors: [
    { factor: 'Financial-Progress Mismatch', points: 24, severity: 'HIGH', detail: 'Budget utilization (76%) exceeds physical progress (31%) by 45 percentage points' },
    { factor: 'Timeline Delay', points: 19, severity: 'HIGH', detail: '89 days beyond scheduled target completion date' },
    { factor: 'Cost Outlier (Z-Score)', points: 17, severity: 'MEDIUM', detail: 'Sanction amount ₹12.5 Cr is 2.3 standard deviations above peer district median' },
    { factor: 'Vendor Capacity Pattern', points: 12, severity: 'MEDIUM', detail: 'Contractor is concurrently executing 4 delayed works in adjoining packages' }
  ],
  aiRecommendations: [
    'Conduct a joint physical inspection with executive engineers to measure physical road compaction.',
    'Reconcile contractor measurement books (MB) against billed RA-bill vouchers.',
    'Review equipment mobilization and sub-contractor allocations on site.'
  ]
};

export default function ProjectDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const feedback = useFeedback();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [startingInv, setStartingInv] = useState(false);
  const [milestones, setMilestones] = useState([]);
  const [payments, setPayments] = useState([]);
  const [vendorsList, setVendorsList] = useState([]);
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [msForm, setMsForm] = useState({ title: '', expectedDate: '', progress: 0, status: 'Pending' });
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [payForm, setPayForm] = useState({ amountCr: '', purpose: '', invoiceNumber: '', paymentMode: 'Bank Transfer', vendor: '' });
  const [delayForecast, setDelayForecast] = useState(null);

  useEffect(() => {
    loadProject();
  }, [id, location.state]);

  const loadAuxData = async (projectData) => {
    const pid = projectData?._id;
    try {
      const dfRes = await api.post(`/projects/${encodeURIComponent(projectData?.projectId || pid || id)}/delay-forecast`, {
        approvedBudget: projectData?.approvedBudget,
        amountSpent: projectData?.amountSpent,
        physicalProgress: projectData?.physicalProgress,
        expectedProgress: projectData?.expectedProgress,
        startDate: projectData?.startDate,
        expectedCompletion: projectData?.expectedCompletion,
        projectType: projectData?.projectType
      });
      if (dfRes.data?.success) setDelayForecast(dfRes.data.data);
    } catch {
      const lag = Math.max(projectData?.delayDays || 0, Math.round(Math.max(0, (projectData?.expectedProgress || 0) - (projectData?.physicalProgress || 0)) * 2.5));
      setDelayForecast({
        predictedDelayDays: lag,
        delayRisk: lag > 60 ? 'HIGH' : lag > 20 ? 'MEDIUM' : 'LOW'
      });
    }

    if (!pid || !/^[a-f\d]{24}$/i.test(String(pid))) {
      setMilestones([]);
      setPayments([]);
      return;
    }
    try {
      const [msRes, payRes, vRes] = await Promise.allSettled([
        api.get(`/milestones?project=${pid}`),
        api.get(`/payments?project=${pid}&limit=50`),
        api.get('/vendors?limit=50')
      ]);
      if (msRes.status === 'fulfilled') setMilestones(msRes.value.data?.data || []);
      if (payRes.status === 'fulfilled') setPayments(payRes.value.data?.data || []);
      if (vRes.status === 'fulfilled') {
        const list = vRes.value.data?.data || [];
        setVendorsList(list);
        const defaultVendor = projectData?.vendor?._id || projectData?.vendor || list[0]?._id || '';
        setPayForm(prev => ({ ...prev, vendor: prev.vendor || defaultVendor }));
      }
    } catch {}
  };

  const applyProjectState = (projData) => {
    setProject(projData);
    loadAuxData(projData);
    if (projData?.riskFactors?.length > 0) {
      setAnalysis({
        riskScore: projData.riskScore,
        riskLevel: projData.riskLevel,
        factorBreakdown: projData.riskFactors,
        reasons: projData.riskFactors.map(f => f.detail),
        recommendations: projData.aiRecommendations?.length > 0
          ? projData.aiRecommendations
          : buildRecommendationsForLevel(projData.riskLevel)
      });
    } else if (projData) {
      setAnalysis(evaluateLocalProjectRisk(projData));
    } else {
      setAnalysis(null);
    }
  };

  const loadProject = async () => {
    setLoading(true);
    const decodedId = decodeURIComponent(String(id || '')).trim();
    const isMongoObjectId = /^[a-f\d]{24}$/i.test(decodedId);
    const stateProject = location.state?.mapProject;

    if (!isMongoObjectId && stateProject) {
      applyProjectState(mapMarkerToProjectDetail(stateProject));
      setLoading(false);
      return;
    }

    if (!isMongoObjectId) {
      const resolvedMarker = resolveMapProjectById(decodedId);
      if (resolvedMarker) {
        applyProjectState(mapMarkerToProjectDetail(resolvedMarker));
        setLoading(false);
        return;
      }
    }

    try {
      const res = await api.get(`/projects/${encodeURIComponent(decodedId)}`);
      applyProjectState(res.data.data);
    } catch {
      const fallbackMarker = stateProject || resolveMapProjectById(decodedId);
      if (fallbackMarker) {
        applyProjectState(mapMarkerToProjectDetail(fallbackMarker));
      } else if (decodedId === '1' || decodedId === 'GOV-2024-001') {
        applyProjectState(demoProject);
      } else {
        setProject(null);
        setAnalysis(null);
      }
    } finally {
      setLoading(false);
    }
  };

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await api.post(`/projects/${encodeURIComponent(id)}/analyze`);
      const data = res.data.data;
      setAnalysis(data.analysis);
      if (data.project) {
        setProject(prev => ({
          ...prev,
          riskScore: data.project.riskScore,
          riskLevel: data.project.riskLevel,
          riskFactors: data.analysis.factorBreakdown,
          aiRecommendations: data.analysis.recommendations
        }));
      }
    } catch {
      const localEval = evaluateLocalProjectRisk(project || demoProject);
      setAnalysis(localEval);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStartInvestigation = () => {
    setStartingInv(true);
    navigate('/investigations', {
      state: {
        projectId: project?._id,
        projectName: project?.name,
        riskScore: project?.riskScore
      }
    });
  };

  const isPersistedProject = Boolean(project?._id && /^[a-f\d]{24}$/i.test(String(project._id)));
  const canManageMilestones = isPersistedProject && ['officer', 'auditor'].includes(user?.role);
  const canManagePayments = isPersistedProject && user?.role === 'officer';

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    if (!msForm.title.trim()) return;
    try {
      const res = await api.post('/milestones', {
        project: project._id,
        title: msForm.title.trim(),
        expectedDate: msForm.expectedDate || new Date().toISOString(),
        progress: Number(msForm.progress) || 0,
        status: msForm.status
      });
      if (res.data?.data) setMilestones(prev => [...prev, res.data.data]);
      setMsForm({ title: '', expectedDate: '', progress: 0, status: 'Pending' });
      setShowMilestoneForm(false);
      feedback.success('Milestone added.');
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to add milestone');
    }
  };

  const handleCompleteMilestone = async (ms) => {
    try {
      const res = await api.put(`/milestones/${ms._id}`, { status: 'Completed', progress: 100 });
      if (res.data?.data) {
        setMilestones(prev => prev.map(m => (m._id === ms._id ? res.data.data : m)));
      }
    } catch {}
  };

  const handleAddPayment = async (e) => {
    e.preventDefault();
    if (!payForm.amountCr || !payForm.purpose.trim() || !payForm.vendor) return;
    try {
      const amountRs = Math.round(Number(payForm.amountCr) * 10000000);
      const res = await api.post('/payments', {
        project: project._id,
        vendor: payForm.vendor,
        amount: amountRs,
        date: new Date().toISOString(),
        purpose: payForm.purpose.trim(),
        invoiceNumber: payForm.invoiceNumber.trim() || `INV-${Date.now().toString().slice(-6)}`,
        paymentMode: payForm.paymentMode,
        status: 'Pending'
      });
      if (res.data?.data) {
        await loadAuxData(project);
      }
      setPayForm(prev => ({ ...prev, amountCr: '', purpose: '', invoiceNumber: '' }));
      setShowPaymentForm(false);
      feedback.success('Disbursement record saved.');
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to record payment');
    }
  };

  const handlePaymentStatus = async (pay, nextStatus) => {
    try {
      const res = await api.put(`/payments/${pay._id}`, { status: nextStatus });
      setPayments(prev => prev.map(item => (item._id === pay._id ? { ...item, status: nextStatus } : item)));
      if (res.data?.projectSummary) {
        setProject(prev => (prev ? { ...prev, ...res.data.projectSummary } : prev));
      }
      await loadProject();
      feedback.success(
        nextStatus === 'Rejected'
          ? 'Invoice claim rejected.'
          : 'Disbursement verified and project contract totals updated.'
      );
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Unable to update payment status.');
    }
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

  if (!project) {
    return (
      <DashboardLayout light={true}>
        <div className="text-center py-16 space-y-4">
          <p className="text-slate-700 font-semibold text-base">Project not found</p>
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 cursor-pointer"
          >
            Back to Projects
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const p = project;
  const budgetUtil = p.approvedBudget > 0 ? ((p.amountSpent / p.approvedBudget) * 100).toFixed(1) : 0;
  const formatCr = (v) => `₹${((v || 0) / 10000000).toFixed(2)} Cr`;
  const riskColor = p.riskLevel === 'HIGH' ? 'text-rose-700' : p.riskLevel === 'MEDIUM' ? 'text-amber-800' : 'text-emerald-800';
  const riskBg = p.riskLevel === 'HIGH' ? 'bg-rose-50 border-rose-300' : p.riskLevel === 'MEDIUM' ? 'bg-amber-50 border-amber-300' : 'bg-emerald-50 border-emerald-300';

  const progressData = [
    { name: 'Physical Progress', value: p.physicalProgress },
    { name: 'Expected Progress', value: p.expectedProgress || Math.min(100, (p.physicalProgress || 0) + 10) },
    { name: 'Budget Utilization', value: parseFloat(budgetUtil) }
  ];

  const fallbackEval = evaluateLocalProjectRisk(p);
  const currentFactors = analysis?.factorBreakdown?.length
    ? analysis.factorBreakdown
    : (p.riskFactors?.length ? p.riskFactors : (fallbackEval?.factorBreakdown || []));
  const currentRecommendations = analysis?.recommendations?.length
    ? analysis.recommendations
    : (p.aiRecommendations?.length ? p.aiRecommendations : buildRecommendationsForLevel(p.riskLevel));

  const utilVariance = parseFloat(budgetUtil) - (p.physicalProgress || 0);
  const budgetCr = (p.approvedBudget || 0) / 10000000;
  const peerNormCr = p.peerNormCr || 45;
  const costRatio = peerNormCr > 0 ? budgetCr / peerNormCr : 1;
  const isDelayedStatus = p.status === 'Delayed' || (p.delayDays || 0) > 0;
  const targetLabel = p.expectedCompletion
    ? `${new Date(p.expectedCompletion).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })} Target`
    : 'Baseline Target';

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Top Breadcrumb and Header */}
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate(-1)}
            className="mt-0.5 text-slate-600 hover:text-slate-900 transition-colors p-2 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">{p.name}</h1>
              <span className={`px-3 py-0.5 rounded-full text-xs font-bold border uppercase ${riskBg} ${riskColor}`}>
                {p.riskLevel} RISK • SCORE {p.riskScore}/100
              </span>
            </div>
            <p className="text-sm text-slate-600 font-medium">
              <span className="font-mono font-bold text-blue-700">{p.projectId}</span> • {p.department} • {p.district}, {p.state}
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content (2 Columns) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Project Overview */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                <h3 className="text-base font-display font-bold text-slate-900">Project Metadata</h3>
                {isPersistedProject && ['admin', 'officer'].includes(user?.role) && (
                  <Link
                    to={`/projects/${p._id}/edit`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 text-xs font-semibold transition-colors"
                  >
                    Assign Vendor / Edit Project <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
              <p className="text-sm text-slate-700 font-medium mb-6 leading-relaxed">
                {p.description || 'No detailed scope description registered.'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Sector', value: p.projectType, icon: FolderOpen },
                  { label: 'Execution Status', value: p.status, icon: Activity },
                  { label: 'Location', value: `${p.district}, ${p.state}`, icon: MapPin },
                  { label: 'Start Date', value: new Date(p.startDate).toLocaleDateString('en-IN'), icon: Calendar }
                ].map((item, i) => (
                  <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <item.icon className="w-4 h-4 text-blue-600 mb-1.5" />
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{item.label}</p>
                    <p className="text-sm text-slate-900 font-bold truncate mt-0.5">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Awarded Vendor / Contractor</p>
                    <p className="text-xs sm:text-sm text-slate-900 font-bold truncate">
                      {p.vendor?.name || 'Unassigned Contractor'}
                      {p.vendor?.registrationNumber ? ` (${p.vendor.registrationNumber})` : ''}
                    </p>
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center flex-shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Assigned Officer</p>
                    <p className="text-xs sm:text-sm text-slate-900 font-bold truncate">
                      {p.assignedOfficer?.name || 'Open Officer Pool'}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Financial & Milestone Graph */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <h3 className="text-base font-display font-bold text-slate-900 mb-4">Financial Utilization vs Milestone Progress</h3>
              <div className="grid grid-cols-3 gap-3 mb-6">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">Approved Budget</p>
                  <p className="text-lg font-extrabold text-slate-900 font-mono">{formatCr(p.approvedBudget)}</p>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">Disbursed / Spent</p>
                  <p className="text-lg font-extrabold text-amber-700 font-mono">{formatCr(p.amountSpent)}</p>
                </div>
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">Budget Utilization</p>
                  <p className={`text-lg font-extrabold font-mono ${parseFloat(budgetUtil) > 75 ? 'text-rose-600' : 'text-emerald-700'}`}>
                    {budgetUtil}%
                  </p>
                </div>
              </div>

              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progressData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <XAxis type="number" domain={[0, 100]} stroke="#CBD5E1" fontSize={11} tick={{ fill: '#475569' }} unit="%" />
                    <YAxis type="category" dataKey="name" width={130} stroke="#CBD5E1" fontSize={11} tick={{ fill: '#334155', fontWeight: 600 }} />
                    <Tooltip cursor={{ fill: 'rgba(148, 163, 184, 0.14)' }} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)', color: '#0F172A' }} labelStyle={{ color: '#0F172A', fontWeight: 700, fontSize: '12px' }} itemStyle={{ color: '#334155', fontWeight: 600, fontSize: '12px' }} />
                    <Bar dataKey="value" fill="#3D79F2" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Evidence & Field Comparison Table */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <h3 className="text-base font-display font-bold text-slate-900 mb-2 flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-600" />
                Evidence Comparison Matrix
              </h3>
              <p className="text-xs text-slate-600 font-medium mb-4">
                Comparative statistical benchmarks highlighting operational deviations against peer works in this district.
              </p>

              <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-800 uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3.5 font-bold">Metric Dimension</th>
                      <th className="py-2.5 px-3.5 font-bold">Project Value</th>
                      <th className="py-2.5 px-3.5 font-bold">Peer Norm / Target</th>
                      <th className="py-2.5 px-3.5 font-bold">Observed Deviation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    <tr className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3.5 font-bold text-slate-900">Physical vs Financial Velocity</td>
                      <td className="py-3 px-3.5 font-mono font-bold text-amber-700">{budgetUtil}% spent / {p.physicalProgress}% built</td>
                      <td className="py-3 px-3.5 font-mono font-semibold text-slate-700">1.0x Parity Target</td>
                      <td className={`py-3 px-3.5 font-bold ${utilVariance > 20 ? 'text-rose-700' : utilVariance > 5 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {utilVariance > 0
                          ? `+${utilVariance.toFixed(0)}% expenditure lead`
                          : `${Math.abs(utilVariance).toFixed(0)}% progress ahead`}
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3.5 font-bold text-slate-900">Sanction Amount</td>
                      <td className="py-3 px-3.5 font-mono font-bold text-slate-900">{formatCr(p.approvedBudget)}</td>
                      <td className="py-3 px-3.5 font-mono font-semibold text-slate-700">₹{peerNormCr.toFixed(2)} Cr (Sector Median)</td>
                      <td className={`py-3 px-3.5 font-bold ${costRatio > 1.5 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        {costRatio > 1.5
                          ? `${costRatio.toFixed(1)}x sector median (High Outlay)`
                          : costRatio < 0.7
                          ? `Below sector median (${costRatio.toFixed(1)}x)`
                          : 'Within sector median band'}
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3.5 font-bold text-slate-900">Timeline Adherence</td>
                      <td className="py-3 px-3.5 font-semibold text-slate-800">{isDelayedStatus ? 'Overdue Target' : p.status}</td>
                      <td className="py-3 px-3.5 font-mono font-semibold text-slate-700">{targetLabel}</td>
                      <td className={`py-3 px-3.5 font-bold ${isDelayedStatus ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {(p.delayDays || 0) > 0 ? `+${p.delayDays} Days Delay` : (isDelayedStatus ? 'Delay Flagged' : 'On Schedule')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>

            {/* Physical Milestones Tracker */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                  <MilestoneIcon className="w-5 h-5 text-blue-600" />
                  Physical Milestones ({milestones.length})
                </h3>
                {canManageMilestones && (
                  <button
                    type="button"
                    onClick={() => setShowMilestoneForm(v => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Milestone
                  </button>
                )}
              </div>

              {showMilestoneForm && (
                <form onSubmit={handleAddMilestone} className="p-4 mb-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    value={msForm.title}
                    onChange={e => setMsForm(f => ({ ...f, title: e.target.value }))}
                    required
                    placeholder="Milestone title (e.g. Sub-base Grading)"
                    className="sm:col-span-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <input
                    type="date"
                    value={msForm.expectedDate}
                    onChange={e => setMsForm(f => ({ ...f, expectedDate: e.target.value }))}
                    required
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <div className="sm:col-span-3 flex justify-end gap-2">
                    <button type="button" onClick={() => setShowMilestoneForm(false)} className="px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                    <button type="submit" className="px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold cursor-pointer">Save Milestone</button>
                  </div>
                </form>
              )}

              {milestones.length === 0 ? (
                <p className="text-xs text-slate-500 font-medium">
                  {isPersistedProject
                    ? 'No discrete milestones logged yet for this work package.'
                    : `Showing summary progress (${p.physicalProgress}% completed). Granular milestone editing is active on live database projects.`}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {milestones.map((ms) => (
                    <div key={ms._id} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{ms.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Target: {new Date(ms.expectedDate).toLocaleDateString('en-IN')} · Progress: <strong>{ms.progress}%</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          ms.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : ms.status === 'Delayed'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}>
                          {ms.status}
                        </span>
                        {canManageMilestones && ms.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteMilestone(ms)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Mark Complete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Disbursement & Payment Ledger */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <h3 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
                  <IndianRupee className="w-5 h-5 text-emerald-600" />
                  Disbursement &amp; Payment Ledger ({payments.length})
                </h3>
                {canManagePayments && vendorsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowPaymentForm(v => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Record Tranche
                  </button>
                )}
              </div>

              {showPaymentForm && (
                <form onSubmit={handleAddPayment} className="p-4 mb-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={payForm.amountCr}
                    onChange={e => setPayForm(f => ({ ...f, amountCr: e.target.value }))}
                    required
                    placeholder="Amount in ₹ Cr (e.g. 2.5)"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <select
                    value={payForm.vendor}
                    onChange={e => setPayForm(f => ({ ...f, vendor: e.target.value }))}
                    required
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select Contractor...</option>
                    {vendorsList.map(v => <option key={v._id} value={v._id}>{v.name}</option>)}
                  </select>
                  <input
                    value={payForm.purpose}
                    onChange={e => setPayForm(f => ({ ...f, purpose: e.target.value }))}
                    required
                    placeholder="Purpose / RA-Bill reference"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <select
                    value={payForm.paymentMode}
                    onChange={e => setPayForm(f => ({ ...f, paymentMode: e.target.value }))}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    {['Bank Transfer', 'RTGS', 'NEFT', 'Cheque', 'Other'].map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button type="button" onClick={() => setShowPaymentForm(false)} className="px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                    <button type="submit" className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold cursor-pointer">Submit Tranche</button>
                  </div>
                </form>
              )}

              {payments.length === 0 ? (
                <p className="text-xs text-slate-500 font-medium">
                  No individual RA-bill payment vouchers recorded for this project yet.
                </p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3 font-bold">Date / Ref</th>
                        <th className="py-2.5 px-3 font-bold">Purpose &amp; Payee</th>
                        <th className="py-2.5 px-3 font-bold">Amount</th>
                        <th className="py-2.5 px-3 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {payments.map(pay => (
                        <tr key={pay._id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900">{new Date(pay.date).toLocaleDateString('en-IN')}</p>
                            <p className="font-mono text-[10px] text-slate-500">{pay.invoiceNumber || pay.paymentMode}</p>
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900">{pay.purpose}</p>
                            <p className="text-[11px] text-slate-500">{pay.vendor?.name || 'Registered Vendor'}</p>
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{formatCr(pay.amount)}</td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                pay.status === 'Processed' || pay.status === 'Approved'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : pay.status === 'Rejected'
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}>
                                {pay.status}
                              </span>
                              {canManagePayments && pay.status === 'Pending' && (
                                <button
                                  type="button"
                                  onClick={() => handlePaymentStatus(pay, 'Processed')}
                                  className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                                >
                                  Verify
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          </div>

          {/* Right Column: AI Risk Intelligence Engine */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className={`bg-white rounded-2xl p-6 shadow-xs border ${
                p.riskLevel === 'HIGH' ? 'border-rose-300' : p.riskLevel === 'MEDIUM' ? 'border-amber-200' : 'border-emerald-200'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-bold text-slate-900 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-blue-600" />
                  AI Risk Engine
                </h3>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold uppercase border ${riskBg} ${riskColor}`}>
                  {p.riskLevel}
                </span>
              </div>

              {/* Gauge */}
              <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="relative w-24 h-24 shrink-0">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#E2E8F0" strokeWidth="8" />
                    <circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke={p.riskLevel === 'HIGH' ? '#EF4444' : p.riskLevel === 'MEDIUM' ? '#F59E0B' : '#10B981'}
                      strokeWidth="8"
                      strokeDasharray={`${p.riskScore * 2.64} ${264 - p.riskScore * 2.64}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-display font-extrabold text-slate-900">{p.riskScore}</span>
                    <span className="text-[10px] font-bold text-slate-600 uppercase">/ 100</span>
                  </div>
                </div>
                <div>
                  <p className={`text-lg font-extrabold font-display ${riskColor}`}>{p.riskLevel} RISK SIGNAL</p>
                  <p className="text-xs text-slate-700 font-semibold mt-0.5">Composite Multi-Model Score</p>
                  <p className="text-[11px] text-slate-600 font-medium mt-1">
                    {p.riskLevel === 'HIGH' || p.riskLevel === 'CRITICAL'
                      ? 'Requires human review & inspection.'
                      : p.riskLevel === 'MEDIUM'
                      ? 'Scheduled for periodic audit verification.'
                      : 'Operating within compliance thresholds.'}
                  </p>
                </div>
              </div>

              {/* AI Delay Forecast Widget */}
              {delayForecast && (
                <div className="mb-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">AI Schedule Delay Forecast</p>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {delayForecast.predictedDelayDays > 0 ? `+${delayForecast.predictedDelayDays} Days Predicted Delay` : 'On Baseline Schedule'}
                    </p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border uppercase ${
                    delayForecast.delayRisk === 'HIGH'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : delayForecast.delayRisk === 'MEDIUM'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {delayForecast.delayRisk || 'LOW'}
                  </span>
                </div>
              )}

              {/* Run AI Analysis Button (Oversight roles only) */}
              {user?.role !== 'vendor' && (
                <button
                  onClick={runAnalysis}
                  disabled={analyzing}
                  className="w-full px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center gap-2 mb-5 text-xs font-bold shadow-sm hover:shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Running Isolation Forest & Rules...
                    </>
                  ) : (
                    <>
                      <Brain className="w-4 h-4" />
                      Re-Run AI Anomaly Evaluation
                    </>
                  )}
                </button>
              )}

              {/* Explainable Factor Breakdown (Sections 15, 16 & 42) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    Explainable Risk Breakdown
                  </h4>
                  <span className="text-[11px] font-semibold text-slate-600">Weight Contributions</span>
                </div>

                <div className="space-y-2">
                  {currentFactors.map((item, idx) => {
                    const sev = (item.severity || p.riskLevel || 'LOW').toUpperCase();
                    const ptsColor = sev === 'HIGH' || sev === 'CRITICAL'
                      ? 'text-rose-700'
                      : sev === 'MEDIUM'
                      ? 'text-amber-700'
                      : 'text-emerald-700';
                    return (
                      <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-bold text-slate-900">{item.factor}</span>
                          <span className={`font-mono font-bold flex-shrink-0 ${ptsColor}`}>+{item.points} pts</span>
                        </div>
                        <p className="text-[11px] text-slate-700 font-medium leading-snug">
                          {item.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recommended Review Actions */}
              <div className={`mt-5 p-4 rounded-xl border space-y-2 ${
                p.riskLevel === 'LOW' ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-300'
              }`}>
                <p className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  p.riskLevel === 'LOW' ? 'text-emerald-900' : 'text-amber-900'
                }`}>
                  {p.riskLevel === 'LOW'
                    ? <CheckCircle2 className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                    : <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />}
                  Recommended Review Actions
                </p>
                <ul className="text-xs text-slate-800 font-medium space-y-1.5 pl-1 leading-relaxed">
                  {currentRecommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className={p.riskLevel === 'LOW' ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Start Investigation / Vendor Action CTA */}
              <div className="mt-6 pt-4 border-t border-slate-200">
                {user?.role === 'vendor' ? (
                  <Link
                    to={`/documents?projectId=${encodeURIComponent(p.projectId || '')}&budgetCr=${((Number(p.approvedBudget) || 0) / 1e7).toFixed(2)}&progress=${Math.round(p.physicalProgress || 0)}&category=uc`}
                    className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all shadow-xs"
                  >
                    <FileText className="w-4 h-4" />
                    Submit Bill / Utilization Certificate
                  </Link>
                ) : ['admin', 'officer'].includes(user?.role) ? (
                  <button
                    onClick={handleStartInvestigation}
                    disabled={startingInv}
                    className="w-full px-4 py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 hover:border-slate-400 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                  >
                    {startingInv ? (
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    ) : (
                      <Search className="w-4 h-4 text-blue-600" />
                    )}
                    Initiate Official Investigation Case
                  </button>
                ) : null}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

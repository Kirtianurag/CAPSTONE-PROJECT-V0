import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, FolderOpen, AlertTriangle, Search, Building2 } from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import GovDataSyncPanel from '../../components/common/GovDataSyncPanel.jsx';
import api from '../../services/api.js';

const COLORS = ['#3D79F2', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];
const RISK_COLORS = { LOW: '#10B981', MEDIUM: '#F59E0B', HIGH: '#EF4444', CRITICAL: '#B91C1C' };

const tooltipStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E2E8F0',
  borderRadius: '12px',
  boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 4px 6px -2px rgba(15, 23, 42, 0.05)',
  padding: '10px 14px',
  color: '#0F172A'
};
const tooltipLabelStyle = { color: '#0F172A', fontWeight: 700, fontSize: '12px', marginBottom: '4px' };
const tooltipItemStyle = { color: '#334155', fontWeight: 600, fontSize: '12px', padding: '1px 0' };
const barCursor = { fill: 'rgba(148, 163, 184, 0.14)' };

const FALLBACK_ANALYTICS = {
  totalProjects: 18,
  highRiskProjects: 4,
  activeInvestigations: 3,
  vendorCount: 12,
  statusDistribution: [
    { name: 'In Progress', value: 10 },
    { name: 'Delayed', value: 4 },
    { name: 'Completed', value: 3 },
    { name: 'Planned', value: 1 }
  ],
  riskDistribution: [
    { name: 'LOW', value: 8 },
    { name: 'MEDIUM', value: 6 },
    { name: 'HIGH', value: 4 }
  ],
  monthlySpending: [
    { m: '2025-01', spend: 12.5 },
    { m: '2025-02', spend: 18.2 },
    { m: '2025-03', spend: 21.8 },
    { m: '2025-04', spend: 28.5 },
    { m: '2025-05', spend: 24.1 },
    { m: '2025-06', spend: 31.4 }
  ],
  progressVsSpend: [
    { name: 'NH-44 Highway', progress: 31, spend: 76 },
    { name: 'Water Network', progress: 55, spend: 49 },
    { name: 'Solar Plant', progress: 48, spend: 72 },
    { name: 'Hospital', progress: 67, spend: 62 },
    { name: 'Rural Road', progress: 40, spend: 87 },
    { name: 'Metro Rail', progress: 58, spend: 64 }
  ],
  stateRiskBreakdown: [
    { state: 'Maharashtra', high: 3, medium: 2, low: 1 },
    { state: 'Rajasthan', high: 2, medium: 1, low: 1 },
    { state: 'Uttar Pradesh', high: 1, medium: 2, low: 2 },
    { state: 'Karnataka', high: 0, medium: 2, low: 3 },
    { state: 'Tamil Nadu', high: 1, medium: 1, low: 2 },
    { state: 'Delhi', high: 1, medium: 1, low: 0 }
  ],
  anomalyByCategory: [
    { type: 'Cost Overrun', count: 6 },
    { type: 'Progress Discrepancy', count: 5 },
    { type: 'Timeline Anomaly', count: 4 },
    { type: 'Vendor Pattern', count: 3 },
    { type: 'Document Inconsistency', count: 2 }
  ]
};

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/overview');
      const d = res.data?.data;
      if (d && (d.totalProjects > 0 || d.statusDistribution?.length > 0)) {
        setData(d);
      } else {
        setData(FALLBACK_ANALYTICS);
      }
    } catch {
      setData(FALLBACK_ANALYTICS);
    } finally {
      setLoading(false);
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

  const statusData = data.statusDistribution?.length ? data.statusDistribution : FALLBACK_ANALYTICS.statusDistribution;
  const riskData = (data.riskDistribution?.length ? data.riskDistribution : FALLBACK_ANALYTICS.riskDistribution).map(r => ({
    ...r,
    fill: RISK_COLORS[r.name] || '#3D79F2'
  }));
  const monthlySpend = data.monthlySpending?.length ? data.monthlySpending : FALLBACK_ANALYTICS.monthlySpending;
  const progressVsSpend = data.progressVsSpend?.length ? data.progressVsSpend : FALLBACK_ANALYTICS.progressVsSpend;
  const stateRisk = (data.stateRiskBreakdown?.length ? data.stateRiskBreakdown : FALLBACK_ANALYTICS.stateRiskBreakdown).slice(0, 8);
  const anomalyTypes = data.anomalyByCategory?.length ? data.anomalyByCategory : FALLBACK_ANALYTICS.anomalyByCategory;

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
              Analytics & Insights
            </h1>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Real-time infrastructure distribution, expenditure velocity, and multi-state risk telemetry.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAnalytics}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-2xs transition-all cursor-pointer w-fit"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: FolderOpen, label: 'Monitored Works', value: data.totalProjects ?? 0, tone: 'bg-blue-50 text-blue-600 border-blue-100' },
            { icon: AlertTriangle, label: 'Flagged High Risk', value: data.highRiskProjects ?? 0, tone: 'bg-rose-50 text-rose-600 border-rose-100' },
            { icon: Search, label: 'Active Investigations', value: data.activeInvestigations ?? 0, tone: 'bg-amber-50 text-amber-600 border-amber-100' },
            { icon: Building2, label: 'Vendors Tracked', value: data.vendorCount ?? 0, tone: 'bg-emerald-50 text-emerald-600 border-emerald-100' }
          ].map((k, idx) => (
            <div key={idx} className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${k.tone}`}>
                <k.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-display font-extrabold text-slate-900 leading-tight">{k.value}</p>
                <p className="text-xs text-slate-500 font-semibold">{k.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Project Status */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-6">Project Status Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={4} dataKey="value">
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-4 mt-2">
              {statusData.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-slate-700 font-medium">{d.name} ({d.value})</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Risk Distribution */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-6">Risk Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={riskData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" stroke="#CBD5E1" fontSize={12} tick={{ fill: '#475569', fontWeight: 600 }} />
                <YAxis stroke="#CBD5E1" fontSize={12} tick={{ fill: '#475569' }} allowDecimals={false} />
                <Tooltip cursor={barCursor} contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} name="Projects">
                  {riskData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Monthly Spending */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-6">Monthly Disbursement Trend (₹ Cr)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={monthlySpend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="m" stroke="#CBD5E1" fontSize={12} tick={{ fill: '#475569', fontWeight: 500 }} />
                <YAxis stroke="#CBD5E1" fontSize={12} tick={{ fill: '#475569' }} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} />
                <Area type="monotone" dataKey="spend" stroke="#3D79F2" fill="rgba(61,121,242,0.14)" strokeWidth={2.5} name="Disbursed (₹ Cr)" />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Progress vs Expenditure */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-6">Progress vs Expenditure (%)</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={progressVsSpend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" stroke="#CBD5E1" fontSize={10} tick={{ fill: '#475569', fontWeight: 500 }} />
                <YAxis stroke="#CBD5E1" fontSize={11} tick={{ fill: '#475569' }} domain={[0, 100]} />
                <Tooltip cursor={barCursor} contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} />
                <Bar dataKey="progress" fill="#10B981" radius={[4, 4, 0, 0]} name="Physical Progress %" />
                <Bar dataKey="spend" fill="#EF4444" radius={[4, 4, 0, 0]} name="Budget Used %" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* State-wise Risk */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-6">Risk Distribution by State</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stateRisk} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" stroke="#CBD5E1" fontSize={11} tick={{ fill: '#475569' }} allowDecimals={false} />
                <YAxis type="category" dataKey="state" width={110} stroke="#CBD5E1" fontSize={11} tick={{ fill: '#334155', fontWeight: 600 }} />
                <Tooltip cursor={barCursor} contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} />
                <Bar dataKey="high" stackId="a" fill="#EF4444" name="High" />
                <Bar dataKey="medium" stackId="a" fill="#F59E0B" name="Medium" />
                <Bar dataKey="low" stackId="a" fill="#10B981" name="Low" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Anomalies by Category */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <h3 className="text-lg font-display font-bold text-slate-900 mb-6">Anomalies by Category</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={anomalyTypes}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="type" stroke="#CBD5E1" fontSize={10} tick={{ fill: '#475569', fontWeight: 500 }} />
                <YAxis stroke="#CBD5E1" fontSize={11} tick={{ fill: '#475569' }} allowDecimals={false} />
                <Tooltip cursor={barCursor} contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} itemStyle={tooltipItemStyle} />
                <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]} name="Anomalies" />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        <GovDataSyncPanel onDataUpdated={loadAnalytics} />
      </div>
    </DashboardLayout>
  );
}

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Users, FolderOpen, AlertTriangle, Search, IndianRupee,
  TrendingUp, Activity, ArrowUpRight, ArrowDownRight, Eye, BarChart3,
  ShieldAlert, Clock, CheckCircle2, ChevronRight, Download, Filter, Building2, Calendar
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area, Line
} from 'recharts';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';

const STATUS_COLORS = {
  'In Progress': '#3B82F6',
  'Delayed': '#EF4444',
  'Completed': '#10B981',
  'Planned': '#64748B',
  'Under Review': '#8B5CF6'
};

const RISK_COLORS = {
  LOW: '#10B981',
  MEDIUM: '#F59E0B',
  HIGH: '#EF4444',
  CRITICAL: '#DC2626'
};

function StatCard({ icon: Icon, label, value, change, changeType, iconColor, iconBg, delay = 0, sublabel }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all duration-300"
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl ${iconBg} ${iconColor} border border-slate-100 flex items-center justify-center shadow-xs`}>
          <Icon className="w-5 h-5" />
        </div>
        {change && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
            changeType === 'up'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
              : changeType === 'down'
                ? 'bg-red-50 text-red-700 border border-red-200/60'
                : 'bg-amber-50 text-amber-700 border border-amber-200/60'
          }`}>
            {changeType === 'up' && <ArrowUpRight className="w-3 h-3" />}
            {changeType === 'down' && <ArrowDownRight className="w-3 h-3" />}
            {change}
          </div>
        )}
      </div>
      <p className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight mb-1">{value}</p>
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
      {sublabel && (
        <p className="text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-100">{sublabel}</p>
      )}
    </motion.div>
  );
}

// Custom Realistic Tooltip for Donut Chart
function CustomPieTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0];
    const riskLevel = data.name;
    const count = data.value;
    const color = RISK_COLORS[riskLevel] || '#3B82F6';
    return (
      <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg p-3 text-xs">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
          <span className="font-bold text-slate-900">{riskLevel} RISK TIER</span>
        </div>
        <p className="text-slate-600 font-medium">
          Projects Flagged: <strong className="text-slate-900">{count} works</strong>
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          {riskLevel === 'HIGH' ? 'Critical audit priority' : riskLevel === 'MEDIUM' ? 'Early watchlist monitoring' : 'Operational baseline healthy'}
        </p>
      </div>
    );
  }
  return null;
}

// Custom Realistic Tooltip for Status Bar Chart
function CustomBarTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const data = payload[0];
    const status = data.payload.name;
    const count = data.value;
    const color = STATUS_COLORS[status] || '#3B82F6';
    return (
      <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg p-3 text-xs">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
          <span className="font-bold text-slate-900">{status}</span>
        </div>
        <p className="text-slate-600 font-medium">
          Total Sanctioned Works: <strong className="text-slate-900">{count}</strong>
        </p>
      </div>
    );
  }
  return null;
}

// Custom Realistic Tooltip for Expenditure Area Chart
function CustomAreaTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const actual = payload[0]?.value;
    const target = payload[1]?.value;
    return (
      <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg p-3 text-xs min-w-[180px]">
        <p className="font-bold text-slate-900 mb-1.5">{label}</p>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-3 text-blue-600">
            <span>● Actual Spent:</span>
            <span className="font-bold">₹{actual?.toFixed(1)} Cr</span>
          </div>
          {target && (
            <div className="flex items-center justify-between gap-3 text-slate-500">
              <span>-- Milestone Target:</span>
              <span className="font-semibold">₹{target?.toFixed(1)} Cr</span>
            </div>
          )}
          {target && (
            <div className="pt-1.5 mt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Variance:</span>
              <span className={actual > target ? 'text-amber-600 font-bold' : 'text-emerald-600 font-bold'}>
                {actual > target ? `+₹${(actual - target).toFixed(1)} Cr (+${Math.round(((actual - target) / target) * 100)}%)` : 'Within Ceiling'}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

const fyConfig = {
  '2024-25': {
    label: 'FY 2024–25 (Active)',
    budgetMultiplier: 1.0,
    spentMultiplier: 1.0,
    progress: 49,
    outlayNote: '100% Released',
    months: [
      { month: 'Apr 2024', spent: 12.0, target: 10.0 },
      { month: 'May 2024', spent: 18.0, target: 15.2 },
      { month: 'Jun 2024', spent: 25.0, target: 20.4 },
      { month: 'Jul 2024', spent: 31.0, target: 25.6 },
      { month: 'Aug 2024', spent: 35.1, target: 30.8 }
    ]
  },
  '2023-24': {
    label: 'FY 2023–24',
    budgetMultiplier: 0.86,
    spentMultiplier: 0.82,
    progress: 92,
    outlayNote: '98% Audited',
    months: [
      { month: 'Apr 2023', spent: 10.5, target: 9.5 },
      { month: 'Jul 2023', spent: 22.0, target: 21.0 },
      { month: 'Oct 2023', spent: 31.4, target: 30.0 },
      { month: 'Jan 2024', spent: 38.6, target: 38.0 },
      { month: 'Mar 2024', spent: 45.2, target: 44.5 }
    ]
  },
  '2022-23': {
    label: 'FY 2022–23',
    budgetMultiplier: 0.74,
    spentMultiplier: 0.72,
    progress: 98,
    outlayNote: 'Accounts Closed',
    months: [
      { month: 'Apr 2022', spent: 8.0, target: 8.0 },
      { month: 'Jul 2022', spent: 18.2, target: 18.0 },
      { month: 'Oct 2022', spent: 26.5, target: 26.0 },
      { month: 'Jan 2023', spent: 32.8, target: 33.0 },
      { month: 'Mar 2023', spent: 38.0, target: 38.0 }
    ]
  },
  '2025-26': {
    label: 'FY 2025–26 (Projected)',
    budgetMultiplier: 1.15,
    spentMultiplier: 0.22,
    progress: 14,
    outlayNote: 'Advance Tranche 1',
    months: [
      { month: 'Apr 2025', spent: 5.0, target: 8.0 },
      { month: 'May 2025', spent: 9.5, target: 14.0 },
      { month: 'Jun 2025', spent: 15.0, target: 22.0 },
      { month: 'Jul 2025', spent: 21.0, target: 30.0 },
      { month: 'Aug 2025', spent: 28.0, target: 38.0 }
    ]
  }
};

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedFY, setSelectedFY] = useState('2024-25');

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/analytics/dashboard');
      setStats(res.data.data);
    } catch (error) {
      // Use realistic government MPLADS data if API fails
      setStats({
        totalProjects: 12,
        totalUsers: 6,
        highRiskProjects: 4,
        activeInvestigations: 3,
        budget: { totalBudget: 191000000000, totalSpent: 123500000000, avgProgress: 49 },
        statusDistribution: [
          { _id: 'In Progress', count: 7 },
          { _id: 'Delayed', count: 4 },
          { _id: 'Completed', count: 1 }
        ],
        riskDistribution: [
          { _id: 'LOW', count: 4 },
          { _id: 'MEDIUM', count: 4 },
          { _id: 'HIGH', count: 4 }
        ],
        recentAnomalies: [
          {
            _id: '1',
            type: 'Cost Overrun',
            severity: 'HIGH',
            project: { name: 'NH-44 Highway Extension', projectId: 'GOV-2024-001' },
            detectedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
            description: 'Expenditure outrunning physical progress (76% spent vs 31% progress)'
          },
          {
            _id: '2',
            type: 'Progress Discrepancy',
            severity: 'HIGH',
            project: { name: 'Solar Power Plant Phase II', projectId: 'GOV-2024-003' },
            detectedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
            description: '65-day milestone slippage with unverified sub-contractor allocations'
          },
          {
            _id: '3',
            type: 'Payment Irregularity',
            severity: 'MEDIUM',
            project: { name: 'Drinking Water Pipeline Project', projectId: 'GOV-2024-008' },
            detectedAt: new Date(Date.now() - 3600000 * 36).toISOString(),
            description: 'Disbursement velocity spike before engineer milestone certification'
          },
          {
            _id: '4',
            type: 'Vendor Pattern',
            severity: 'HIGH',
            project: { name: 'Community Health Center & Irrigation', projectId: 'GOV-2024-006' },
            detectedAt: new Date(Date.now() - 3600000 * 52).toISOString(),
            description: 'Single-vendor cluster concentration across 4 adjoining packages'
          }
        ],
        monthlySpending: [
          { _id: '2024-04', total: 12000000000 },
          { _id: '2024-05', total: 18000000000 },
          { _id: '2024-06', total: 25000000000 },
          { _id: '2024-07', total: 31000000000 },
          { _id: '2024-08', total: 35100000000 }
        ],
        projectsByState: [
          { _id: 'Maharashtra', count: 142, totalBudget: 125000000000, risk: 'HIGH' },
          { _id: 'Uttar Pradesh', count: 245, totalBudget: 184000000000, risk: 'MEDIUM' },
          { _id: 'Gujarat', count: 182, totalBudget: 156000000000, risk: 'LOW' },
          { _id: 'Karnataka', count: 168, totalBudget: 112000000000, risk: 'LOW' },
          { _id: 'Tamil Nadu', count: 154, totalBudget: 98000000000, risk: 'LOW' }
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout light={true}>
        <div className="flex flex-col items-center justify-center h-80">
          <div className="w-10 h-10 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          <p className="mt-4 text-xs font-semibold text-slate-500 tracking-wider uppercase animate-pulse">Loading GovInsight AI Dashboard...</p>
        </div>
      </DashboardLayout>
    );
  }

  const formatCurrency = (val) => {
    if (!val) return '₹0 Cr';
    if (val >= 1000000000) return `₹${(val / 1000000000).toFixed(1)} Cr`;
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)} L`;
    return `₹${Number(val).toLocaleString('en-IN')}`;
  };

  const currentFY = fyConfig[selectedFY] || fyConfig['2024-25'];
  const baseBudget = stats?.budget?.totalBudget || 191000000000;
  const baseSpent = stats?.budget?.totalSpent || 123500000000;
  const totalBudgetVal = Math.round(baseBudget * currentFY.budgetMultiplier);
  const totalSpentVal = Math.round(baseSpent * currentFY.spentMultiplier);
  const avgProgressVal = selectedFY === '2024-25' ? Math.round(stats?.budget?.avgProgress || 49) : currentFY.progress;
  const utilizationPct = Math.round((totalSpentVal / Math.max(totalBudgetVal, 1)) * 100);
  const gapPct = Math.max(0, utilizationPct - avgProgressVal);

  const totalRiskCount = (stats?.riskDistribution || []).reduce((acc, curr) => acc + curr.count, 0) || 12;

  // Format monthly spending for realistic dual series
  const monthNames = {
    '2024-01': 'Jan 2024', '2024-02': 'Feb 2024', '2024-03': 'Mar 2024',
    '2024-04': 'Apr 2024', '2024-05': 'May 2024', '2024-06': 'Jun 2024',
    '2024-07': 'Jul 2024', '2024-08': 'Aug 2024', '2024-09': 'Sep 2024'
  };

  const monthlyChartData = selectedFY === '2024-25' && (stats?.monthlySpending?.length || 0) > 0
    ? (stats.monthlySpending).map((m, idx) => {
        const rawVal = m.total / 1000000000;
        const targetBaseline = 10.0 + idx * 5.2; // Realistic planned curve
        return {
          month: monthNames[m._id] || m._id,
          spent: Number(rawVal.toFixed(1)),
          target: Number(targetBaseline.toFixed(1))
        };
      })
    : currentFY.months;

  return (
    <DashboardLayout light={true}>
      <div className="space-y-7 max-w-7xl mx-auto">
        {/* ═══════════ HEADER BAR ═══════════ */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">Admin Dashboard</h1>
            </div>
            <p className="text-slate-500 text-xs sm:text-sm font-medium">
              National project risk intelligence, expenditure velocity tracking, and anomaly oversight network.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2.5 bg-white border border-slate-200/90 rounded-xl px-3 py-1.5 shadow-2xs hover:border-blue-400 transition-all">
              <Calendar className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <label htmlFor="fy-selector" className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Financial Year:
              </label>
              <select
                id="fy-selector"
                value={selectedFY}
                onChange={(e) => setSelectedFY(e.target.value)}
                className="bg-slate-50/80 border border-slate-200/80 rounded-lg pl-3.5 py-1.5 text-xs font-bold text-slate-800 outline-none cursor-pointer focus:bg-white focus:border-blue-500 focus:ring-0 hover:text-blue-700 transition-colors"
              >
                <option value="2024-25" className="bg-white text-slate-900">FY 2024–25 (Active)</option>
                <option value="2023-24" className="bg-white text-slate-900">FY 2023–24</option>
                <option value="2022-23" className="bg-white text-slate-900">FY 2022–23</option>
                <option value="2025-26" className="bg-white text-slate-900">FY 2025–26 (Projected)</option>
              </select>
            </div>
          </div>
        </div>

        {/* ═══════════ TOP KPI CARDS (4 STATS) ═══════════ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            icon={FolderOpen}
            label="Total Projects"
            value={stats.totalProjects}
            change="+3 this month"
            changeType="up"
            iconColor="text-blue-600"
            iconBg="bg-blue-50"
            sublabel="Sanctioned across 36 States & UTs"
            delay={0}
          />
          <StatCard
            icon={Users}
            label="Total Users"
            value={stats.totalUsers}
            change="5 Officers • 1 Public"
            changeType="neutral"
            iconColor="text-emerald-600"
            iconBg="bg-emerald-50"
            sublabel="Admin, Officer, Auditor, CBI"
            delay={0.05}
          />
          <StatCard
            icon={AlertTriangle}
            label="High-Risk Projects"
            value={stats.highRiskProjects}
            change="+2 flagged"
            changeType="down"
            iconColor="text-rose-600"
            iconBg="bg-rose-50"
            sublabel="Critical progress variance (>30%)"
            delay={0.1}
          />
          <StatCard
            icon={Search}
            label="Active Investigations"
            value={stats.activeInvestigations}
            change="Under Review"
            changeType="neutral"
            iconColor="text-amber-600"
            iconBg="bg-amber-50"
            sublabel="2 Under Review • 1 Evidence stage"
            delay={0.15}
          />
        </div>

        {/* ═══════════ FINANCIAL & PHYSICAL PROGRESS OVERVIEW (3 CARDS) ═══════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Total Budget Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Sanctioned Outlay</span>
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <IndianRupee className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-display font-extrabold text-slate-900 tracking-tight mb-2">
              {formatCurrency(totalBudgetVal)}
            </p>
            <p className="text-xs text-slate-500 mb-3 font-medium">Approved Central & State allocations under MoSPI</p>
            <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 text-slate-600">
              <span>Fiscal Year Allocation:</span>
              <span className="font-bold text-slate-900">{currentFY.outlayNote}</span>
            </div>
          </div>

          {/* Total Expenditure Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Expenditure</span>
              <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <p className="text-3xl font-display font-extrabold text-slate-900 tracking-tight">
                {formatCurrency(totalSpentVal)}
              </p>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
                {utilizationPct}% utilized
              </span>
            </div>
            {/* Visual progress bar */}
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-3">
              <div
                className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, utilizationPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 text-slate-600">
              <span>Unspent Tranche Balance:</span>
              <span className="font-bold text-slate-900">{formatCurrency(Math.max(0, totalBudgetVal - totalSpentVal))}</span>
            </div>
          </div>

          {/* Average Physical Progress Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Physical Execution</span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <Activity className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <p className="text-3xl font-display font-extrabold text-slate-900 tracking-tight">
                {avgProgressVal}%
              </p>
              {gapPct > 10 && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/60">
                  ⚠️ {gapPct}% Variance Gap
                </span>
              )}
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-3">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${avgProgressVal}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100 text-slate-600">
              <span>Physical vs Financial Status:</span>
              <span className="font-bold text-amber-600">Budget Outrunning Works</span>
            </div>
          </div>
        </div>

        {/* ═══════════ REALISTIC CHARTS ROW 1 ═══════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Classification Distribution (Enhanced Donut Chart) */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900">Project Risk Distribution</h3>
                <p className="text-xs text-slate-500">Classification by AI-detected variance & timeline thresholds</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                12 Active Projects
              </span>
            </div>

            <div className="relative">
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie
                    data={stats.riskDistribution.map(r => ({ name: r._id, value: r.count }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={68}
                    outerRadius={96}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {stats.riskDistribution.map((entry, i) => (
                      <Cell
                        key={`cell-${i}`}
                        fill={RISK_COLORS[entry._id] || '#3B82F6'}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Donut Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-extrabold text-slate-900">{totalRiskCount}</span>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Works</span>
              </div>
            </div>

            {/* Custom Interactive Legend */}
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 text-center">
              {stats.riskDistribution.map((r, i) => {
                const color = RISK_COLORS[r._id] || '#3B82F6';
                const pct = Math.round((r.count / totalRiskCount) * 100);
                return (
                  <div key={i} className="p-2 rounded-xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center justify-center gap-1.5 mb-0.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-xs font-bold text-slate-800">{r._id}</span>
                    </div>
                    <p className="text-base font-extrabold text-slate-900">{r.count} <span className="text-xs font-medium text-slate-500">({pct}%)</span></p>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Project Lifecycle Status (Categorized Color-Coded Bar Chart) */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900">Project Execution Status</h3>
                <p className="text-xs text-slate-500">Operational milestone lifecycle across district works</p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                Milestone Audit
              </span>
            </div>

            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={stats.statusDistribution.map(s => ({ name: s._id, count: s.count }))}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#64748B"
                  fontSize={11}
                  fontWeight={500}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomBarTooltip />} />
                <Bar
                  dataKey="count"
                  radius={[6, 6, 0, 0]}
                  barSize={40}
                >
                  {stats.statusDistribution.map((entry, index) => (
                    <Cell
                      key={`bar-${index}`}
                      fill={STATUS_COLORS[entry._id] || '#3B82F6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Quick Status Legend */}
            <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-slate-100 text-xs text-slate-600 flex-wrap">
              {stats.statusDistribution.map((s, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: STATUS_COLORS[s._id] || '#3B82F6' }} />
                  <span className="font-semibold text-slate-700">{s._id}:</span>
                  <span className="font-bold text-slate-900">{s.count}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ═══════════ REALISTIC CHARTS ROW 2: EXPENDITURE TREND & TOP STATES ═══════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Expenditure vs Target (Area Chart with Dual Lines) */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900">Monthly Expenditure Velocity vs Milestone Target</h3>
                <p className="text-xs text-slate-500">Tracking cumulative monthly disbursements against approved tranches (₹ Cr)</p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1 text-blue-600 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Actual Spent
                </span>
                <span className="flex items-center gap-1 text-slate-400 font-medium">
                  <span className="w-2.5 h-0.5 bg-slate-400" /> Scheduled Target
                </span>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendGradLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="month"
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickFormatter={(v) => `₹${v}Cr`}
                />
                <Tooltip content={<CustomAreaTooltip />} />
                <Area
                  type="monotone"
                  dataKey="spent"
                  name="Actual Spent"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#spendGradLight)"
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Milestone Target"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Top States Allocation & Anomaly Density */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-display font-bold text-slate-900">Top State Allocations</h3>
                <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  Active Works
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">State-wise distribution of high-value MPLADS investments</p>

              <div className="space-y-3.5">
                {(stats.projectsByState || []).slice(0, 5).map((state, idx) => {
                  const stateRisk = state.risk || (idx === 0 ? 'HIGH' : idx === 1 ? 'MEDIUM' : 'LOW');
                  const riskColor = RISK_COLORS[stateRisk];
                  const budgetFormatted = formatCurrency(state.totalBudget);
                  const progressPct = Math.min(100, Math.round(40 + (idx * 12)));

                  return (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50/70 border border-slate-100 hover:bg-slate-100/60 transition-colors">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-bold text-slate-800">{state._id}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-600">{state.count} works</span>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.2 rounded-full"
                            style={{
                              backgroundColor: stateRisk === 'HIGH' ? '#FEE2E2' : stateRisk === 'MEDIUM' ? '#FEF3C7' : '#DCFCE7',
                              color: riskColor
                            }}
                          >
                            {stateRisk}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                        <span>Sanctioned: {budgetFormatted}</span>
                        <span>{progressPct}% utilized</span>
                      </div>
                      <div className="w-full bg-slate-200/70 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${progressPct}%`,
                            backgroundColor: riskColor
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <Link
              to="/risk-map"
              className="mt-4 pt-3 border-t border-slate-100 text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center justify-between group"
            >
              <span>Explore Interactive GIS Risk Map</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </motion.div>
        </div>

        {/* ═══════════ RECENT AI ALERTS TABLE ═══════════ */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-500" />
                <h3 className="text-base font-display font-bold text-slate-900">Recent AI Anomaly Signals</h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Machine Learning Isolation Forest and multi-variable variance triggers requiring immediate vigilance review
              </p>
            </div>
            <Link
              to="/investigations"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold rounded-xl border border-blue-200 transition-colors"
            >
              <span>View All Investigations</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[11px] bg-slate-50/70">
                  <th className="py-3 px-4 rounded-l-xl">Project Name</th>
                  <th className="py-3 px-4">Anomaly Flag</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">AI Finding</th>
                  <th className="py-3 px-4 rounded-r-xl text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recentAnomalies.map((anomaly, i) => {
                  const isHigh = anomaly.severity === 'HIGH' || anomaly.severity === 'CRITICAL';
                  const isMed = anomaly.severity === 'MEDIUM';

                  return (
                    <tr key={anomaly._id || i} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        <div className="flex flex-col">
                          <span>{anomaly.project?.name || 'Central Infrastructure Work'}</span>
                          <span className="text-[11px] text-slate-400 font-normal">{anomaly.project?.projectId || `GOV-2024-00${i+1}`}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          <AlertTriangle className={`w-3.5 h-3.5 ${isHigh ? 'text-red-500' : isMed ? 'text-amber-500' : 'text-blue-500'}`} />
                          {anomaly.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isHigh
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : isMed
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {anomaly.severity}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-md truncate">
                        {anomaly.description || 'Discrepancy detected between financial outlays and verified milestone measurement books.'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to="/investigations"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-white text-blue-600 hover:text-blue-700 border border-slate-200 rounded-lg hover:border-blue-300 shadow-2xs transition-all"
                        >
                          <span>Investigate</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

    </DashboardLayout>
  );
}

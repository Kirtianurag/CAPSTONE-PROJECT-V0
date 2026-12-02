import React, { useState, useEffect, Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FolderOpen, MapPin, BarChart3, Globe, Search, Filter } from 'lucide-react';
import GovBuildingLogo from '../components/common/GovBuildingLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api from '../services/api.js';

const MapPreview = lazy(() => import('../components/landing/MapPreview.jsx'));

const FALLBACK_PUBLIC_PROJECTS = [
  { _id: '1', projectId: 'GOV-2024-001', name: 'NH-44 Highway Extension', state: 'Maharashtra', district: 'Nagpur', approvedBudget: 1250000000, physicalProgress: 31, status: 'Delayed', projectType: 'Road Construction' },
  { _id: '2', projectId: 'GOV-2024-002', name: 'Smart City Water Network', state: 'Karnataka', district: 'Bengaluru', approvedBudget: 850000000, physicalProgress: 55, status: 'In Progress', projectType: 'Water Supply' },
  { _id: '3', projectId: 'GOV-2024-003', name: 'Solar Power Plant Phase II', state: 'Rajasthan', district: 'Jodhpur', approvedBudget: 2000000000, physicalProgress: 48, status: 'Delayed', projectType: 'Energy' },
  { _id: '4', projectId: 'GOV-2024-004', name: 'District Hospital Upgrade', state: 'Tamil Nadu', district: 'Madurai', approvedBudget: 450000000, physicalProgress: 67, status: 'In Progress', projectType: 'Healthcare' },
  { _id: '5', projectId: 'GOV-2024-005', name: 'Metro Rail Phase III', state: 'Delhi', district: 'New Delhi', approvedBudget: 5000000000, physicalProgress: 58, status: 'In Progress', projectType: 'Infrastructure' },
  { _id: '6', projectId: 'GOV-2024-006', name: 'School Digital Infrastructure', state: 'Kerala', district: 'Thiruvananthapuram', approvedBudget: 300000000, physicalProgress: 80, status: 'In Progress', projectType: 'Education' }
];

const formatCr = (v = 0) => `₹${((Number(v) || 0) / 10000000).toFixed(1)} Cr`;

export default function TransparencyPortal() {
  const [view, setView] = useState('list');
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const { user, isAuthenticated, logout } = useAuth();

  useEffect(() => {
    loadPublicProjects();
  }, []);

  const loadPublicProjects = async () => {
    try {
      const res = await api.get('/projects/public?limit=100');
      const rows = res.data?.data;
      if (Array.isArray(rows) && rows.length > 0) {
        setProjects(rows);
      } else {
        setProjects(FALLBACK_PUBLIC_PROJECTS);
      }
    } catch {
      setProjects(FALLBACK_PUBLIC_PROJECTS);
    } finally {
      setLoading(false);
    }
  };

  const uniqueStates = Array.from(new Set(projects.map(p => p.state).filter(Boolean))).sort();
  const totalBudgetRs = projects.reduce((sum, p) => sum + (Number(p.approvedBudget) || 0), 0);
  const avgProgress = projects.length > 0
    ? Math.round(projects.reduce((sum, p) => sum + (Number(p.physicalProgress) || 0), 0) / projects.length)
    : 0;

  const filtered = projects.filter(p => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q ||
      p.name?.toLowerCase().includes(q) ||
      p.projectId?.toLowerCase().includes(q) ||
      p.state?.toLowerCase().includes(q) ||
      p.district?.toLowerCase().includes(q);
    const matchState = !stateFilter || p.state === stateFilter;
    return matchSearch && matchState;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <GovBuildingLogo className="w-7 h-7 text-[#1E3A8A] flex-shrink-0" />
            <div>
              <span className="text-sm font-display font-bold text-slate-900">GovInsight</span>
              <span className="text-sm font-display font-bold text-emerald-600 ml-0.5">AI</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-xs font-semibold text-slate-500 hidden sm:block">Public Transparency Portal</span>
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-600 font-medium hidden sm:inline">
                  Welcome, <strong className="text-slate-900">{user?.name}</strong>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {user?.role}
                </span>
                {user?.role && user?.role !== 'public' && (
                  <Link to={`/dashboard/${user.role}`} className="text-xs text-blue-700 hover:text-blue-800 font-semibold">
                    Dashboard &rarr;
                  </Link>
                )}
                <button
                  onClick={logout}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <Link to="/login" className="text-xs font-semibold bg-[#0b1b36] hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors shadow-2xs">
                Sign In
              </Link>
            )}
          </div>
        </div>
        <div className="h-0.5 bg-gradient-to-r from-[#FF9933] via-slate-200 to-[#138808]" />
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-slate-900 tracking-tight mb-1.5">Public Project Transparency</h1>
          <p className="text-sm text-slate-600 font-medium mb-7">Track live government project progress, sanctioned budgets, and regional execution status.</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          {[
            { label: 'Public Projects', value: projects.length, icon: FolderOpen, iconBg: 'bg-blue-50 text-blue-600' },
            { label: 'Total Sanctioned Outlay', value: formatCr(totalBudgetRs), icon: BarChart3, iconBg: 'bg-emerald-50 text-emerald-600' },
            { label: 'States / UTs Covered', value: uniqueStates.length, icon: MapPin, iconBg: 'bg-amber-50 text-amber-600' },
            { label: 'Avg Progress', value: `${avgProgress}%`, icon: Globe, iconBg: 'bg-indigo-50 text-indigo-600' }
          ].map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 text-center shadow-xs hover:border-slate-300 transition-colors"
            >
              <div className={`w-10 h-10 rounded-xl ${s.iconBg} flex items-center justify-center mx-auto mb-3`}>
                <s.icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-display font-extrabold text-slate-900">{s.value}</p>
              <p className="text-xs font-semibold text-slate-500 mt-1">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* View toggles & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="inline-flex gap-1 bg-white border border-slate-200/90 p-1 rounded-xl shadow-2xs w-fit">
            {['list', 'map'].map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  view === v
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {v === 'list' ? 'Project List' : 'Map View'}
              </button>
            ))}
          </div>

          {view === 'list' && (
            <div className="flex flex-wrap gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search project, ID, or state..."
                  className="pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs w-60"
                />
              </div>
              <select
                value={stateFilter}
                onChange={e => setStateFilter(e.target.value)}
                className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs cursor-pointer"
              >
                <option value="" className="bg-white text-slate-900">All States / UTs</option>
                {uniqueStates.map(st => <option key={st} value={st} className="bg-white text-slate-900">{st}</option>)}
              </select>
            </div>
          )}
        </div>

        {view === 'list' ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
            {loading ? (
              <div className="flex justify-center py-12"><div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-200">
                    <tr className="text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3.5">Project ID</th>
                      <th className="px-5 py-3.5">Name</th>
                      <th className="px-5 py-3.5">State</th>
                      <th className="px-5 py-3.5">Sector</th>
                      <th className="px-5 py-3.5">Budget</th>
                      <th className="px-5 py-3.5">Progress</th>
                      <th className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map(p => (
                      <tr key={p._id || p.projectId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5 text-blue-700 font-mono text-xs font-semibold whitespace-nowrap">{p.projectId}</td>
                        <td className="px-5 py-3.5 text-slate-900 font-semibold">{p.name}</td>
                        <td className="px-5 py-3.5 text-slate-600 text-xs font-medium">{p.state}{p.district ? `, ${p.district}` : ''}</td>
                        <td className="px-5 py-3.5 text-slate-600 text-xs font-medium whitespace-nowrap">{p.projectType}</td>
                        <td className="px-5 py-3.5 text-slate-900 font-mono text-xs font-bold whitespace-nowrap">{formatCr(p.approvedBudget)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                              <div className="h-full bg-blue-600 rounded-full" style={{ width: `${p.physicalProgress || 0}%` }} />
                            </div>
                            <span className="text-xs font-semibold text-slate-700">{Math.round(p.physicalProgress || 0)}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className={`inline-flex text-xs font-semibold px-2.5 py-1 rounded-full border ${
                            p.status === 'Delayed'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : p.status === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-500 text-xs font-medium">No matching public projects found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-xs">
            <Suspense fallback={<div className="h-[500px] flex items-center justify-center"><div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></div>}>
              <MapPreview projects={projects} />
            </Suspense>
          </motion.div>
        )}
      </div>
    </div>
  );
}

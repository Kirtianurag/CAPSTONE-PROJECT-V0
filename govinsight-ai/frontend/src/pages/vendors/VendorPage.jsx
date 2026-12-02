import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Building2, Search, AlertTriangle, CheckCircle2, RefreshCw, Plus, Edit3, Trash2, X
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import ResponsibleAIBanner from '../../components/common/ResponsibleAIBanner.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useFeedback } from '../../context/FeedbackContext.jsx';

const VENDOR_TYPES = [
  'Construction',
  'Infrastructure',
  'Water Supply',
  'Energy',
  'IT Services',
  'Consulting',
  'Supplies',
  'Equipment',
  'Other'
];

const INITIAL_VENDOR_FORM = {
  name: '',
  registrationNumber: '',
  type: 'Construction',
  state: '',
  contactPerson: '',
  gstNumber: '',
  totalContractValueCr: ''
};

export default function VendorPage() {
  const { user } = useAuth();
  const feedback = useFeedback();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_VENDOR_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadVendors();
  }, [typeFilter]);

  const loadVendors = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendors', { params: { type: typeFilter, limit: 100 } });
      setVendors(res.data.data || []);
    } catch {
      setVendors([
        {
          _id: 'v1',
          name: 'Bharat Infra Pvt Ltd',
          registrationNumber: 'INFRA-MH-2019-4421',
          type: 'Construction',
          state: 'Maharashtra',
          contactPerson: 'Vikram Singh',
          totalProjectsAwarded: 5,
          totalContractValue: 45000000000,
          delayedCount: 2,
          highRiskCount: 2,
          averageDelayDays: 68,
          performanceRating: 3.2,
          statusNote: 'Vendor-level pattern requires review (Concentration in district works)'
        },
        {
          _id: 'v2',
          name: 'National Construction Corp',
          registrationNumber: 'NCC-KA-2018-2234',
          type: 'Construction',
          state: 'Karnataka',
          contactPerson: 'Anand Rao',
          totalProjectsAwarded: 3,
          totalContractValue: 25000000000,
          delayedCount: 0,
          highRiskCount: 0,
          averageDelayDays: 4,
          performanceRating: 4.1,
          statusNote: 'Execution performance on schedule'
        },
        {
          _id: 'v3',
          name: 'Green Energy Solutions',
          registrationNumber: 'GES-RJ-2020-1100',
          type: 'Energy',
          state: 'Rajasthan',
          contactPerson: 'Meena Kumari',
          totalProjectsAwarded: 2,
          totalContractValue: 22000000000,
          delayedCount: 1,
          highRiskCount: 1,
          averageDelayDays: 42,
          performanceRating: 3.8,
          statusNote: 'Vendor-level pattern requires review (Equipment delivery timeline)'
        },
        {
          _id: 'v4',
          name: 'Aqua Systems India',
          registrationNumber: 'ASI-TN-2019-3344',
          type: 'Water Supply',
          state: 'Tamil Nadu',
          contactPerson: 'Lakshmi Narayanan',
          totalProjectsAwarded: 4,
          totalContractValue: 18000000000,
          delayedCount: 0,
          highRiskCount: 0,
          averageDelayDays: 8,
          performanceRating: 4.3,
          statusNote: 'Normative milestone progression'
        },
        {
          _id: 'v5',
          name: 'Metro Builders Ltd',
          registrationNumber: 'MBL-DL-2017-5500',
          type: 'Infrastructure',
          state: 'Delhi',
          contactPerson: 'Rajesh Gupta',
          totalProjectsAwarded: 6,
          totalContractValue: 80000000000,
          delayedCount: 3,
          highRiskCount: 2,
          averageDelayDays: 84,
          performanceRating: 3.5,
          statusNote: 'Vendor-level pattern requires review (Multi-package concurrent load)'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm(INITIAL_VENDOR_FORM);
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (v) => {
    setEditingId(v._id);
    setForm({
      name: v.name || '',
      registrationNumber: v.registrationNumber || '',
      type: v.type || 'Construction',
      state: v.state || '',
      contactPerson: v.contactPerson || '',
      gstNumber: v.gstNumber || '',
      totalContractValueCr: v.totalContractValue ? String((v.totalContractValue / 10000000).toFixed(2)) : ''
    });
    setFormError('');
    setShowModal(true);
  };

  const handleSaveVendor = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name: form.name.trim(),
        registrationNumber: form.registrationNumber.trim(),
        type: form.type,
        state: form.state.trim(),
        contactPerson: form.contactPerson.trim(),
        gstNumber: form.gstNumber.trim(),
        totalContractValue: form.totalContractValueCr ? Math.round(Number(form.totalContractValueCr) * 10000000) : 0
      };
      if (editingId) {
        await api.put(`/vendors/${editingId}`, payload);
      } else {
        await api.post('/vendors', payload);
      }
      setShowModal(false);
      await loadVendors();
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Failed to save contractor profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteVendor = async (v) => {
    const ok = await feedback.confirm({
      title: 'Delete Vendor Profile',
      message: `Delete vendor "${v.name}" (${v.registrationNumber})? This action cannot be undone.`,
      confirmText: 'Delete Vendor',
      tone: 'danger'
    });
    if (!ok) return;
    try {
      await api.delete(`/vendors/${v._id}`);
      setVendors(prev => prev.filter(item => item._id !== v._id));
      feedback.success(`Deleted ${v.name}.`);
    } catch (err) {
      feedback.error(err?.response?.data?.message || 'Failed to delete vendor');
    }
  };

  const canManageVendors = user?.role === 'admin';
  const filtered = vendors.filter(v => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      v.name?.toLowerCase().includes(q) ||
      v.registrationNumber?.toLowerCase().includes(q) ||
      v.state?.toLowerCase().includes(q)
    );
  });

  const formatCr = (val) => `₹${((val || 0) / 10000000).toFixed(1)} Cr`;

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">Vendor Intelligence &amp; Capacity Analytics</h1>
              <span className="bg-blue-50 text-blue-700 text-xs px-2.5 py-0.5 rounded-full border border-blue-200 font-bold">
                {vendors.length} Contractors
              </span>
            </div>
            <p className="text-sm text-slate-600 font-medium mt-1">
              Multi-project workload concentration, milestone delays, and peer performance analytics across executing agencies.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={loadVendors}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
            </button>
            {canManageVendors && (
              <button
                type="button"
                onClick={openCreateModal}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Register Vendor
              </button>
            )}
          </div>
        </div>

        <ResponsibleAIBanner />

        {/* Metrics Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Contract Value</p>
            <p className="text-2xl font-display font-extrabold text-emerald-700">
              {formatCr(vendors.reduce((acc, v) => acc + (v.totalContractValue || 0), 0))}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Contractors Tracked</p>
            <p className="text-2xl font-display font-extrabold text-blue-700">
              {vendors.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Concurrent Packages &gt; 3</p>
            <p className="text-2xl font-display font-extrabold text-amber-700">
              {vendors.filter(v => (v.totalProjectsAwarded || 0) >= 4).length}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Capacity Review Flags</p>
            <p className="text-2xl font-display font-extrabold text-rose-700">
              {vendors.filter(v => (v.highRiskCount || 0) > 0 || (v.delayedCount || 0) >= 2).length}
            </p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search vendor name, registration ID, or state..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
            >
              <option value="" className="bg-white text-slate-900">All Sectors</option>
              {VENDOR_TYPES.map(t => (
                <option key={t} value={t} className="bg-white text-slate-900">{t}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Vendor Cards Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-600 rounded-full animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 font-medium shadow-xs">
            No vendors match your search criteria.
          </div>
        ) : (
          <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-xs uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="py-3 px-4 font-bold">Contractor / Vendor</th>
                    <th className="py-3 px-4 font-bold">Reg. ID &amp; State</th>
                    <th className="py-3 px-4 font-bold">Active Works</th>
                    <th className="py-3 px-4 font-bold">Total Contract Value</th>
                    <th className="py-3 px-4 font-bold">Delays &amp; Flags</th>
                    <th className="py-3 px-4 font-bold">AI Capacity Indicator</th>
                    {canManageVendors && <th className="py-3 px-4 text-right font-bold">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((vendor) => {
                    const hasFlag = (vendor.highRiskCount || 0) > 0 || (vendor.totalProjectsAwarded || 0) >= 5;
                    const isPersisted = /^[a-f\d]{24}$/i.test(String(vendor._id || ''));
                    return (
                      <tr key={vendor._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-4 font-medium text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">{vendor.name}</p>
                              <p className="text-xs text-slate-500 font-medium">{vendor.type || 'General Contractor'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-mono text-xs font-semibold text-slate-800">{vendor.registrationNumber}</p>
                          <p className="text-xs text-slate-500">{vendor.state || 'National'}</p>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            (vendor.totalProjectsAwarded || 0) >= 5
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {vendor.totalProjectsAwarded || (vendor.projects?.length || 1)} Projects
                          </span>
                        </td>
                        <td className="py-4 px-4 font-mono font-bold text-emerald-700">
                          {formatCr(vendor.totalContractValue)}
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-xs space-y-0.5">
                            <p className="text-slate-700 font-medium">
                              Delayed works: <span className={(vendor.delayedCount || 0) > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>{vendor.delayedCount || 0}</span>
                            </p>
                            <p className="text-slate-500">
                              Avg delay: <span className="font-mono font-semibold text-slate-700">{vendor.averageDelayDays || 0}d</span>
                            </p>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          {hasFlag ? (
                            <div className="flex items-start gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-xl">
                              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-600" />
                              <span className="leading-tight">
                                {vendor.statusNote || 'Vendor-level pattern requires review'}
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-xl">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Normative execution</span>
                            </div>
                          )}
                        </td>
                        {canManageVendors && (
                          <td className="py-4 px-4 text-right">
                            {isPersisted && (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(vendor)}
                                  title="Edit Vendor"
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteVendor(vendor)}
                                  title="Delete Vendor"
                                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Register / Edit Vendor Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Contractor Profile' : 'Register New Contractor / Vendor'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSaveVendor} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Company Name *</label>
                    <input
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      required
                      placeholder="e.g. Bharat Infra Pvt Ltd"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Registration Number *</label>
                    <input
                      value={form.registrationNumber}
                      onChange={e => setForm(f => ({ ...f, registrationNumber: e.target.value }))}
                      required
                      placeholder="e.g. INFRA-RJ-2025-101"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Sector Type *</label>
                    <select
                      value={form.type}
                      onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    >
                      {VENDOR_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Primary State</label>
                    <input
                      value={form.state}
                      onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
                      placeholder="e.g. Maharashtra"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person</label>
                    <input
                      value={form.contactPerson}
                      onChange={e => setForm(f => ({ ...f, contactPerson: e.target.value }))}
                      placeholder="Authorized representative"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Total Contract Value (₹ Cr)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={form.totalContractValueCr}
                      onChange={e => setForm(f => ({ ...f, totalContractValueCr: e.target.value }))}
                      placeholder="e.g. 45"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN</label>
                  <input
                    value={form.gstNumber}
                    onChange={e => setForm(f => ({ ...f, gstNumber: e.target.value }))}
                    placeholder="15-digit GST registration (optional)"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Saving...' : editingId ? 'Update Vendor' : 'Register Vendor'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

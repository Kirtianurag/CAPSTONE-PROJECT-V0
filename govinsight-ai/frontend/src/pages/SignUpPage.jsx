import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  Eye, EyeOff, Mail, Lock, User, Building2,
  MapPin, ArrowRight, CheckCircle2, UserCheck, AlertCircle, Hash
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import GovBuildingLogo from '../components/common/GovBuildingLogo.jsx';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const VENDOR_SECTORS = [
  'Construction', 'Infrastructure', 'Water Supply', 'Energy',
  'IT Services', 'Consulting', 'Supplies', 'Equipment', 'Other'
];

const INDIAN_STATES = [
  'All India / Central Authority',
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi (NCT)', 'Jammu & Kashmir', 'Ladakh', 'Chandigarh', 'Puducherry'
];

export default function SignUpPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'public',
    department: 'General Public',
    state: 'All India / Central Authority',
    vendorMode: 'existing',
    vendor: '',
    companyName: '',
    registrationNumber: '',
    gstNumber: '',
    vendorType: 'Construction'
  });
  const [vendorDirectory, setVendorDirectory] = useState([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { register, getDashboardPath } = useAuth();

  useEffect(() => {
    if (formData.role !== 'vendor') return;
    let active = true;
    setLoadingDirectory(true);
    axios.get(`${API_URL}/vendors/directory`)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        setVendorDirectory(list);
        if (list.length === 0) {
          setFormData(prev => ({ ...prev, vendorMode: 'new' }));
        }
      })
      .catch(() => {
        if (!active) return;
        setVendorDirectory([]);
        setFormData(prev => ({ ...prev, vendorMode: 'new' }));
      })
      .finally(() => {
        if (active) setLoadingDirectory(false);
      });
    return () => { active = false; };
  }, [formData.role]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSelectExistingVendor = (vendorId) => {
    const chosen = vendorDirectory.find(v => v._id === vendorId);
    setFormData(prev => ({
      ...prev,
      vendor: vendorId,
      companyName: chosen ? chosen.name : '',
      department: chosen ? chosen.name : ''
    }));
  };

  const handleRoleChange = (role) => {
    let defaultDept = 'General Public';
    if (role === 'officer') defaultDept = 'Public Works Department (PWD)';
    if (role === 'investigator') defaultDept = 'Central Bureau of Investigation (CBI)';
    if (role === 'auditor') defaultDept = 'Comptroller and Auditor General (CAG)';
    if (role === 'vendor') defaultDept = '';
    if (role === 'admin') defaultDept = 'MoSPI DIID System Administration';

    setError('');
    setFormData((prev) => ({
      ...prev,
      role,
      department: defaultDept
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.role === 'vendor') {
      if (formData.vendorMode === 'existing' && !formData.vendor) {
        setError('Please select your registered contractor company or switch to "Register New Firm".');
        return;
      }
      if (formData.vendorMode === 'new' && (!formData.companyName.trim() || !formData.registrationNumber.trim())) {
        setError('Please enter your Company Legal Name and Contractor Registration Number.');
        return;
      }
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (!agreeTerms) {
      setError('Please agree to the Government Portal Terms of Use.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        department: formData.role === 'vendor'
          ? (formData.companyName.trim() || formData.department)
          : formData.department,
        state: formData.state,
        ...(formData.role === 'vendor' ? {
          vendorMode: formData.vendorMode,
          vendor: formData.vendorMode === 'existing' ? formData.vendor : undefined,
          companyName: formData.companyName.trim() || undefined,
          registrationNumber: formData.vendorMode === 'new' ? formData.registrationNumber.trim() : undefined,
          gstNumber: formData.vendorMode === 'new' && formData.gstNumber.trim() ? formData.gstNumber.trim() : undefined,
          vendorType: formData.vendorType
        } : {})
      };
      const res = await register(payload);

      if (res.success) {
        setSuccess('Account created successfully! Taking you in...');
        const targetPath = getDashboardPath(res.user?.role || formData.role);
        navigate(targetPath, { replace: true });
      } else {
        setError(res.message || 'Registration failed. Please try again.');
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred during signup.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800">
      {/* ═══════════ LEFT PANEL — Visual / Information (LIGHT THEME) ═══════════ */}
      <div
        className="hidden lg:flex lg:w-[44%] relative overflow-hidden border-r border-slate-200"
        style={{
          background: 'linear-gradient(135deg, #EFF4FB 0%, #E2EDF8 45%, #DCE7F5 100%)'
        }}
      >
        {/* Subtle grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h40v40H0V0zm20 20h20v20H20V20zM0 20h20v20H0V20zm20-20h20v20H20V0z' fill='%230F294A' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E")`
          }}
        />

        <div className="relative z-10 flex flex-col justify-between px-12 py-12 w-full">
          {/* Logo Header */}
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link to="/" className="inline-flex items-center gap-3 group">
              <GovBuildingLogo className="w-9 h-9 text-[#1E3A8A] flex-shrink-0 group-hover:scale-105 transition-transform" />
              <div>
                <span className="text-2xl font-display font-bold text-slate-900 tracking-tight">GovInsight</span>
                <span className="text-2xl font-display font-bold text-saffron-500 ml-1">AI</span>
              </div>
            </Link>
          </motion.div>

          {/* Core Benefits */}
          <div className="my-auto py-6 space-y-6">
            <div>
              <h2 className="text-3xl font-display font-bold text-slate-900 leading-tight mb-3">
                Join the Pan-India
                <br />
                <span className="bg-gradient-to-r from-blue-700 to-indigo-700 bg-clip-text text-transparent">
                  MPLADS Oversight Team
                </span>
              </h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Register as a public citizen, district monitoring officer, auditor, or authorized investigator to access real-time project risk alerts and analytics.
              </p>
            </div>

            {/* Feature Cards */}
            <div className="space-y-3">
              {[
                { title: 'Citizens & RTI Activists', desc: 'Verify local works, track expenditure, and download verified audit summaries.' },
                { title: 'Project & District Officers', desc: 'Upload Administrative Sanctions and monitor contractor execution timelines.' },
                { title: 'Auditors & Regulators', desc: 'Inspect AI anomaly risk scores, financial variances, and project red flags.' }
              ].map((feat, idx) => (
                <div key={idx} className="bg-white/80 border border-slate-200/80 rounded-xl p-3.5 shadow-xs">
                  <p className="text-xs font-bold text-slate-900">{feat.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer note */}
          <div className="pt-6 border-t border-slate-200/80 text-xs text-slate-500">
            <span>Official Digital Public Good Initiative • Ministry of Statistics</span>
          </div>
        </div>
      </div>

      {/* ═══════════ RIGHT PANEL — Sign Up Form (LIGHT THEME) ═══════════ */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-10 relative bg-slate-50 overflow-y-auto">
        <div className="relative w-full max-w-[500px] my-auto">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-2.5 mb-5">
            <GovBuildingLogo className="w-8 h-8 text-[#1E3A8A] flex-shrink-0" />
            <div>
              <span className="text-xl font-display font-bold text-slate-900">GovInsight</span>
              <span className="text-xl font-display font-bold text-saffron-500 ml-1">AI</span>
            </div>
          </div>

          {/* Header */}
          <div className="mb-6">
            <h1 className="text-2xl lg:text-3xl font-display font-bold text-slate-900">Create an Account</h1>
            <p className="text-sm text-slate-500 mt-1">
              Register new access credentials for GovInsight AI
            </p>
          </div>

          {/* Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white border border-slate-200/90 rounded-2xl p-6 lg:p-7 shadow-xl shadow-slate-200/60"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                    placeholder="e.g. Kirti Sharma"
                    required
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                    placeholder="name@organization.gov.in or email@gmail.com"
                    required
                  />
                </div>
              </div>

              {/* Account Role Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Select User Role
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {[
                    { id: 'public', label: 'Public' },
                    { id: 'officer', label: 'Officer' },
                    { id: 'auditor', label: 'Auditor' },
                    { id: 'investigator', label: 'Investigator' },
                    { id: 'vendor', label: 'Vendor' },
                    { id: 'admin', label: 'Admin' }
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleRoleChange(r.id)}
                      className={`py-2 px-2.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer text-center ${
                        formData.role === r.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Contractor Company Onboarding vs Department + State */}
              {formData.role === 'vendor' ? (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Contractor Firm Association
                    </label>
                    <div className="inline-flex rounded-lg bg-white border border-slate-200 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, vendorMode: 'existing' }))}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          formData.vendorMode === 'existing'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Existing Firm ({vendorDirectory.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData(p => ({ ...p, vendorMode: 'new', vendor: '' }))}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          formData.vendorMode === 'new'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Register New Firm
                      </button>
                    </div>
                  </div>

                  {formData.vendorMode === 'existing' ? (
                    <div className="space-y-2">
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                        <select
                          value={formData.vendor}
                          onChange={(e) => handleSelectExistingVendor(e.target.value)}
                          className="w-full pl-11 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                          required
                        >
                          <option value="">
                            {loadingDirectory ? 'Loading registered companies...' : 'Select your registered vendor firm...'}
                          </option>
                          {vendorDirectory.map(v => (
                            <option key={v._id} value={v._id}>
                              {v.name} ({v.registrationNumber}) {v.state ? `— ${v.state}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      {(() => {
                        const chosen = vendorDirectory.find(v => v._id === formData.vendor);
                        if (!chosen) {
                          return (
                            <p className="text-[11px] text-slate-500">
                              Select the firm awarding/executing contracts, or switch to <strong>Register New Firm</strong>.
                            </p>
                          );
                        }
                        return (
                          <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span>
                              Account will be assigned to <strong>{chosen.name}</strong> ({chosen.registrationNumber}).
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Company Legal Name *</label>
                          <div className="relative">
                            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              name="companyName"
                              value={formData.companyName}
                              onChange={handleChange}
                              required
                              placeholder="e.g. Kirti Buildcon Pvt Ltd"
                              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Registration / License No. *</label>
                          <div className="relative">
                            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                              type="text"
                              name="registrationNumber"
                              value={formData.registrationNumber}
                              onChange={handleChange}
                              required
                              placeholder="e.g. INFRA-MH-2026-1042"
                              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                            />
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Work Sector</label>
                          <select
                            name="vendorType"
                            value={formData.vendorType}
                            onChange={handleChange}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-600"
                          >
                            {VENDOR_SECTORS.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">GSTIN (Optional)</label>
                          <input
                            type="text"
                            name="gstNumber"
                            value={formData.gstNumber}
                            onChange={handleChange}
                            placeholder="e.g. 27AABCK1234M1Z5"
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Primary Operating State</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <select
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 text-xs font-medium focus:outline-none focus:border-blue-600"
                      >
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                      Department
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                      <input
                        type="text"
                        name="department"
                        value={formData.department}
                        onChange={handleChange}
                        className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                        placeholder="e.g. PWD / NHAI / Citizen"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                      State / Jurisdiction
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                      <select
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        className="w-full pl-11 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                      >
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className="w-full pl-11 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                      placeholder="Min 6 characters"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className="w-full pl-11 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                      placeholder="Re-enter password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Agree Terms */}
              <div className="pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    required
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    I acknowledge that access is monitored under the National Public Procurement Oversight guidelines.
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl text-sm shadow-md shadow-blue-500/20 active:scale-[0.99] disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    Complete Registration
                  </>
                )}
              </button>
            </form>

            {/* Link to Sign In */}
            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-600">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </motion.div>

          {/* Navigation Links */}
          <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
            <Link to="/" className="hover:text-slate-800 transition-colors flex items-center gap-1 font-medium">
              ← Back to Home
            </Link>
            <Link to="/transparency" className="hover:text-blue-700 text-blue-600 transition-colors flex items-center gap-1 font-medium">
              Public Portal <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}


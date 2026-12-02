import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UserCog, Briefcase, Search, ClipboardCheck, Users, Building2,
  Eye, EyeOff, Mail, Lock, ArrowRight, ChevronRight, UserPlus, KeyRound, X, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useFeedback } from '../context/FeedbackContext.jsx';
import api from '../services/api.js';
import GovBuildingLogo from '../components/common/GovBuildingLogo.jsx';

// Ashoka Chakra SVG component (24 spokes) in subtle light tone
function AshokaChakra({ className = '', size = 120 }) {
  const spokes = [];
  for (let i = 0; i < 24; i++) {
    const angle = (i * 360) / 24;
    spokes.push(
      <line
        key={i}
        x1="50" y1="50" x2="50" y2="12"
        stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"
        transform={`rotate(${angle} 50 50)`}
      />
    );
  }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
      <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="8" fill="currentColor" opacity="0.25" />
      {spokes}
    </svg>
  );
}

export default function LoginPage() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [devResetHint, setDevResetHint] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const navigate = useNavigate();
  const { login, getDashboardPath } = useAuth();
  const feedback = useFeedback();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(email, password, remember);
    if (result.success) {
      navigate(getDashboardPath(result.user.role));
    } else {
      setError(result.message || 'Invalid credentials');
    }
    setLoading(false);
  };

  const openForgotModal = () => {
    setResetStep(1);
    setResetEmail(email || '');
    setResetToken('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setDevResetHint('');
    setResetError('');
    setShowForgotModal(true);
  };

  const handleRequestResetToken = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail.trim() });
      const issuedToken = res.data?.data?.resetToken || '';
      if (issuedToken) {
        setDevResetHint(issuedToken);
        setResetToken(issuedToken);
      } else {
        setDevResetHint('');
      }
      setResetStep(2);
    } catch (err) {
      setResetError(err?.response?.data?.message || 'Unable to process recovery request.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleConfirmPasswordReset = async (e) => {
    e.preventDefault();
    setResetError('');
    if (resetNewPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }
    setResetLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: resetEmail.trim(),
        token: resetToken.trim(),
        newPassword: resetNewPassword
      });
      setEmail(resetEmail.trim());
      setPassword('');
      setShowForgotModal(false);
      feedback.success('Password reset complete. Sign in with your new password.');
    } catch (err) {
      setResetError(err?.response?.data?.message || 'Invalid or expired reset token.');
    } finally {
      setResetLoading(false);
    }
  };

  const demoAccounts = [
    { role: 'Admin', email: 'admin@govinsight.in', icon: UserCog, color: 'from-blue-600 to-indigo-600', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
    { role: 'Officer', email: 'officer@govinsight.in', icon: Briefcase, color: 'from-emerald-600 to-teal-600', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { role: 'Investigator', email: 'investigator@govinsight.in', icon: Search, color: 'from-amber-600 to-orange-600', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
    { role: 'Auditor', email: 'auditor@govinsight.in', icon: ClipboardCheck, color: 'from-purple-600 to-violet-600', badge: 'bg-purple-50 text-purple-700 border-purple-200' },
    { role: 'Vendor', email: 'vendor@govinsight.in', icon: Building2, color: 'from-cyan-600 to-blue-600', badge: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
    { role: 'Public', email: 'public@govinsight.in', icon: Users, color: 'from-slate-600 to-gray-700', badge: 'bg-slate-100 text-slate-700 border-slate-200' }
  ];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-800">
      {/* ═══════════ LEFT PANEL — Visual / Branding (LIGHT THEME) ═══════════ */}
      <div
        className="hidden lg:flex lg:w-[48%] relative overflow-hidden border-r border-slate-200"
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

        {/* Ambient radial glows */}
        <div
          className="absolute top-[10%] left-[15%] w-[450px] h-[450px] rounded-full pointer-events-none opacity-40"
          style={{
            background: 'radial-gradient(circle, rgba(59,130,246,0.18) 0%, transparent 70%)'
          }}
        />
        <div
          className="absolute bottom-[8%] right-[10%] w-[380px] h-[380px] rounded-full pointer-events-none opacity-30"
          style={{
            background: 'radial-gradient(circle, rgba(249,115,22,0.14) 0%, transparent 70%)'
          }}
        />

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between px-14 py-12 w-full">
          {/* Ashoka Chakra watermark */}
          <div className="absolute top-[52%] left-[50%] -translate-x-1/2 -translate-y-1/2 opacity-[0.05] pointer-events-none text-slate-900">
            <AshokaChakra size={480} />
          </div>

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

          {/* Headline & Mission */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.5 }}
            className="my-auto py-8"
          >
            <h1 className="text-3xl lg:text-4xl font-display font-extrabold text-slate-900 leading-tight mb-4">
              Transparent Public
              <br />
              Infrastructure
              <br />
              <span className="bg-gradient-to-r from-royal-600 via-blue-700 to-indigo-700 bg-clip-text text-transparent">
                Intelligence Platform
              </span>
            </h1>
            <p className="text-slate-600 leading-relaxed text-sm max-w-md">
              AI-assisted risk assessment, multi-source anomaly detection, and automated sanction verification across all 28 States and 8 Union Territories.
            </p>

            {/* Key Metric Badges */}
            <div className="mt-8 grid grid-cols-3 gap-3">
              {[
                { value: '36', label: 'States & UTs', desc: 'Pan-India Coverage' },
                { value: '12,400+', label: 'MPLADS Projects', desc: 'Live Monitoring' },
                { value: '94.7%', label: 'Risk Accuracy', desc: 'AI Decision Support' }
              ].map((item, idx) => (
                <div key={idx} className="bg-white/85 backdrop-blur-xs border border-slate-200/90 rounded-xl p-3.5 shadow-xs">
                  <p className="text-lg font-bold text-slate-900 font-mono">{item.value}</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{item.label}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Footer note */}
          <div className="pt-6 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
            <span>Ministry of Statistics & Programme Implementation</span>
            <span>Government of India</span>
          </div>
        </div>
      </div>

      {/* ═══════════ RIGHT PANEL — Login Form (LIGHT THEME) ═══════════ */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative bg-slate-50">
        {/* Subtle dot pattern */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle, #334155 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />

        <div className="relative w-full max-w-[440px]">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-2.5 mb-6">
            <GovBuildingLogo className="w-8 h-8 text-[#1E3A8A] flex-shrink-0" />
            <div>
              <span className="text-xl font-display font-bold text-slate-900">GovInsight</span>
              <span className="text-xl font-display font-bold text-saffron-500 ml-1">AI</span>
            </div>
          </div>

          {/* Header */}
          <div className="mb-6">
            <h2 className="text-2xl lg:text-3xl font-display font-bold text-slate-900">Sign In</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your credentials to access the central intelligence dashboard
            </p>
          </div>

          {/* White Card Container */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-white border border-slate-200/90 rounded-2xl p-7 shadow-xl shadow-slate-200/60"
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 flex-shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                    placeholder="name@govinsight.in"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-sm placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-slate-600 font-medium">Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={openForgotModal}
                  className="text-blue-600 hover:text-blue-700 font-semibold transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-xl text-sm shadow-md shadow-blue-500/20 active:scale-[0.99] disabled:opacity-60 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Link to Sign Up */}
            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-600">
                Don't have an account?{' '}
                <Link
                  to="/signup"
                  className="font-bold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1"
                >
                  Create an account <UserPlus className="w-3.5 h-3.5" />
                </Link>
              </p>
            </div>

            {/* Quick Access Demo Accounts */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-[10px] text-slate-500 text-center mb-3 uppercase tracking-wider font-bold">
                Quick Access Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                {demoAccounts.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.role}
                      type="button"
                      onClick={() => { setEmail(acc.email); setPassword('password123'); }}
                      className="group flex items-center gap-2 text-xs p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200 text-slate-700 hover:text-slate-900 transition-all cursor-pointer text-left"
                    >
                      <div className={`w-6 h-6 rounded-lg bg-gradient-to-br ${acc.color} flex items-center justify-center flex-shrink-0 shadow-xs`}>
                        <Icon className="w-3.5 h-3.5 text-white" />
                      </div>
                      <span className="font-semibold truncate">{acc.role}</span>
                      <ChevronRight className="w-3.5 h-3.5 ml-auto text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Footer Navigation */}
          <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
            <Link to="/" className="hover:text-slate-800 transition-colors flex items-center gap-1 font-medium">
              ← Back to Home
            </Link>
            <Link to="/transparency" className="hover:text-blue-700 text-blue-600 transition-colors flex items-center gap-1 font-medium">
              Public Transparency Portal <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Password Recovery Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <KeyRound className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900">Account Password Recovery</h3>
                  <p className="text-xs text-slate-500">
                    {resetStep === 1 ? 'Step 1 of 2: Request a time-limited reset token' : 'Step 2 of 2: Enter token and set a new password'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700">
                {resetError}
              </div>
            )}

            {resetStep === 1 ? (
              <form onSubmit={handleRequestResetToken} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Registered Email
                  </label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@govinsight.in"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    {resetLoading ? 'Issuing Token...' : 'Request Reset Token'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordReset} className="space-y-3.5">
                {devResetHint ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Development Recovery Token Issued
                    </p>
                    <p className="font-mono break-all text-[11px] bg-white px-2 py-1 rounded border border-emerald-200">
                      {devResetHint}
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 font-medium">
                    If an account matches <strong>{resetEmail}</strong>, use the issued recovery token below (expires in 15 min).
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Recovery Token
                  </label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste recovery token"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    New Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetNewPassword}
                    onChange={(e) => setResetNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={resetConfirmPassword}
                    onChange={(e) => setResetConfirmPassword(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setResetStep(1)}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    &larr; Change Email
                  </button>
                  <button
                    type="submit"
                    disabled={resetLoading}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    {resetLoading ? 'Updating...' : 'Reset Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

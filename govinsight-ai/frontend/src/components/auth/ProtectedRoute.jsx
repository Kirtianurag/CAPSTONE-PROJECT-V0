import React from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, LayoutDashboard, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles = [] }) {
  const { user, loading, isAuthenticated, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-11 h-11 border-4 border-blue-500/20 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Verifying session access...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles.length > 0 && !roles.includes(user.role)) {
    const dashboardPath = getDashboardPath ? getDashboardPath(user.role) : '/';
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-slate-900">
        <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-2xl p-8 sm:p-10 text-center shadow-xl shadow-slate-200/60 space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8 text-rose-600" />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              Restricted Area · {user?.role || 'Unauthorized'} Role
            </span>
            <h2 className="text-2xl font-display font-extrabold text-slate-900">Access Denied</h2>
            <p className="text-sm text-slate-600 font-medium leading-relaxed">
              Your current role does not have permission to view this page under Separation-of-Duties access controls.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 justify-center pt-1">
            <Link
              to={dashboardPath}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" /> Go to Dashboard
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}

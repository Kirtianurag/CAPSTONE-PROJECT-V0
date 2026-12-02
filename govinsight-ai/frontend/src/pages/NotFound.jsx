import React from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import GovBuildingLogo from '../components/common/GovBuildingLogo.jsx';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 text-slate-900">
      <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-2xl p-8 text-center shadow-xs space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mx-auto">
          <GovBuildingLogo className="w-9 h-9 text-[#1E3A8A]" />
        </div>
        <div>
          <p className="text-5xl font-display font-extrabold text-slate-200 tracking-tight mb-1">404</p>
          <h1 className="text-2xl font-display font-extrabold text-slate-900">Page Not Found</h1>
          <p className="text-sm text-slate-600 font-medium mt-2">
            The page you are looking for does not exist or has been moved.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center pt-1">
          <Link
            to="/"
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors"
          >
            <Home className="w-4 h-4" /> Go Home
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

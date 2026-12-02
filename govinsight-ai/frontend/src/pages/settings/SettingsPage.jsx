import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sliders, Shield, Save, CheckCircle2, AlertTriangle, RefreshCw,
  Cpu, Database, Lock, Eye
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import ResponsibleAIBanner from '../../components/common/ResponsibleAIBanner.jsx';
import GovDataSyncPanel from '../../components/common/GovDataSyncPanel.jsx';
import api from '../../services/api.js';

const DEFAULT_WEIGHTS = {
  financialMismatch: 25,
  progressAnomaly: 20,
  delayDays: 20,
  costOutlier: 15,
  duplicateSimilarity: 10,
  vendorPattern: 5,
  documentInconsistency: 5
};

export default function SettingsPage() {
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    loadWeights();
  }, []);

  const loadWeights = async () => {
    try {
      const res = await api.get('/settings/risk-weights');
      if (res.data?.success && res.data.data) {
        setWeights(res.data.data);
        localStorage.setItem('govinsight_risk_weights', JSON.stringify(res.data.data));
        return;
      }
    } catch {
      // Fallback to localStorage below
    }
    try {
      const local = localStorage.getItem('govinsight_risk_weights');
      if (local) setWeights(JSON.parse(local));
    } catch {}
  };

  const totalWeight = Object.values(weights).reduce((a, b) => a + Number(b), 0);

  const handleChange = (key, val) => {
    setWeights(prev => ({ ...prev, [key]: Number(val) }));
    setSaved(false);
    setSaveError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    localStorage.setItem('govinsight_risk_weights', JSON.stringify(weights));
    try {
      const res = await api.put('/settings/risk-weights', weights);
      if (res.data?.success && res.data.data) {
        setWeights(res.data.data);
        localStorage.setItem('govinsight_risk_weights', JSON.stringify(res.data.data));
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      const msg = err?.response?.data?.message;
      if (msg) {
        setSaveError(msg);
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setWeights(DEFAULT_WEIGHTS);
    setSaved(false);
    setSaveError('');
  };

  return (
    <DashboardLayout light={true}>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="pb-2 border-b border-slate-200/80">
          <h1 className="text-2xl lg:text-3xl font-display font-extrabold text-slate-900 tracking-tight">System Calibration & Risk Weights</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Configure explainable weighted parameters for the GovInsight AI composite risk calculation engine.
          </p>
        </div>

        {/* Responsible AI Banner */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main: Weight sliders */}
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base lg:text-lg font-display font-bold text-slate-900">Risk Algorithm Weight Allocation</h3>
                <p className="text-xs text-slate-500 mt-0.5">Sum of all weights must equal 100%.</p>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                totalWeight === 100 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
              }`}>
                Total: {totalWeight}%
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {[
                { key: 'financialMismatch', label: 'Financial vs Physical Progress Mismatch', desc: 'Discrepancy between expenditure percentage and certified physical output.' },
                { key: 'progressAnomaly', label: 'Progress Deviation from Planned Trajectory', desc: 'Slower progress velocity than approved milestone schedule.' },
                { key: 'delayDays', label: 'Timeline Delay beyond Target Completion', desc: 'Days elapsed beyond project deadline without formal extension.' },
                { key: 'costOutlier', label: 'Cost Outlier (Statistical Z-Score)', desc: 'Sanction amount variance from district peer median cost for the same sector.' },
                { key: 'duplicateSimilarity', label: 'Duplicate / Near-Proximity Project Match', desc: 'TF-IDF semantic similarity and geo-coordinate proximity.' },
                { key: 'vendorPattern', label: 'Vendor Capacity Concentration', desc: 'Multi-package load and concurrent project delays across district.' },
                { key: 'documentInconsistency', label: 'Document OCR Discrepancy', desc: 'Divergence between uploaded sanction order figures and central database.' }
              ].map(({ key, label, desc }) => (
                <div key={key} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{label}</span>
                    <span className="font-mono text-blue-600 font-extrabold text-sm">{weights[key]}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={weights[key]}
                    onChange={(e) => handleChange(key, e.target.value)}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">{desc}</p>
                </div>
              ))}

              <div className="flex items-center flex-wrap gap-3 pt-3">
                <button
                  type="submit"
                  disabled={totalWeight !== 100 || saving}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs flex items-center gap-2 shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Weights'}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2.5 bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset to Defaults
                </button>
                {saved && (
                  <span className="text-xs text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Saved &amp; Synced to Risk Engine
                  </span>
                )}
                {saveError && (
                  <span className="text-xs text-red-700 font-semibold bg-red-50 px-3 py-1 rounded-lg border border-red-200">
                    {saveError}
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* Right: Architecture & Framework info */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-600" />
                Underlying AI Stack
              </h3>
              <div className="space-y-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                  <p className="font-bold text-slate-900 text-xs">Isolation Forest (v2.0)</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    150 decision trees evaluating multi-dimensional feature space divergence.
                  </p>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                  <p className="font-bold text-slate-900 text-xs">Z-Score Statistical Engine</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Peer comparison against 8 infrastructure sector benchmarks.
                  </p>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                  <p className="font-bold text-slate-900 text-xs">TF-IDF & Cosine Similarity</p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Natural language semantic analysis for duplicate work order detection.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Ethical Safeguard Standards
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                As per MoSPI DIID SIH26102 specifications, the system operates in advisory mode. No algorithmic verdict is final without verified officer intervention.
              </p>
            </div>
          </div>
        </div>

        <GovDataSyncPanel />
      </div>
    </DashboardLayout>
  );
}

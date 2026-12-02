import React, { useState, useEffect } from 'react';
import {
  Globe, Database, Cpu, Upload, RefreshCw, CheckCircle2, AlertTriangle, FileSpreadsheet
} from 'lucide-react';
import api from '../../services/api.js';

const MODE_LABELS = {
  real_corpus: { label: 'Real Gov Corpus + Verdicts', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  hybrid_real_corpus: { label: 'Hybrid Real Corpus + Baseline', tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  bootstrap_seed: { label: 'Initial Baseline Seed', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  fallback_offline: { label: 'AI Service Offline (Fallback)', tone: 'bg-slate-100 text-slate-600 border-slate-200' }
};

export default function GovDataSyncPanel({ onDataUpdated }) {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncSource, setSyncSource] = useState('worldbank');
  const [ogdApiKey, setOgdApiKey] = useState('');
  const [ogdResourceId, setOgdResourceId] = useState('');
  const [csvFile, setCsvFile] = useState(null);
  const [datasetLabel, setDatasetLabel] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    loadSyncStatus();
  }, []);

  const loadSyncStatus = async () => {
    try {
      const res = await api.get('/sync/status');
      setStatus(res.data?.data || null);
    } catch {
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLiveSync = async (e) => {
    e.preventDefault();
    setBusyAction('live');
    setBanner(null);
    try {
      const res = await api.post('/sync/live', {
        source: syncSource,
        limit: 16,
        ...(ogdApiKey.trim() ? { ogdApiKey: ogdApiKey.trim() } : {}),
        ...(ogdResourceId.trim() ? { ogdResourceId: ogdResourceId.trim() } : {})
      });
      const d = res.data?.data;
      setBanner({
        ok: true,
        text: `Synced ${d?.totalSynced || 0} public works (${d?.createdCount || 0} new, ${d?.updatedCount || 0} updated) across ${d?.statesCovered || 0} states.`
      });
      await loadSyncStatus();
      if (onDataUpdated) onDataUpdated();
    } catch (err) {
      setBanner({
        ok: false,
        text: err?.response?.data?.message || 'Live public dataset sync failed'
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleCsvImport = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setBanner({ ok: false, text: 'Choose a CSV or JSON dataset file first.' });
      return;
    }
    setBusyAction('import');
    setBanner(null);
    try {
      const fd = new FormData();
      fd.append('file', csvFile);
      if (datasetLabel.trim()) fd.append('sourceLabel', datasetLabel.trim());
      const res = await api.post('/sync/import', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const d = res.data?.data;
      setBanner({
        ok: true,
        text: `Imported ${d?.totalImported || 0} dataset records (${d?.createdCount || 0} new, ${d?.updatedCount || 0} updated) and recalibrated AI benchmarks.`
      });
      setCsvFile(null);
      setDatasetLabel('');
      await loadSyncStatus();
      if (onDataUpdated) onDataUpdated();
    } catch (err) {
      setBanner({
        ok: false,
        text: err?.response?.data?.message || 'Dataset import failed'
      });
    } finally {
      setBusyAction('');
    }
  };

  const handleRetrain = async () => {
    setBusyAction('retrain');
    setBanner(null);
    try {
      const res = await api.post('/sync/retrain-ai');
      const d = res.data?.data;
      setBanner({
        ok: true,
        text: d?.recalibrated
          ? `Retrained AI models & dynamic peer benchmarks using ${d.corpusCount} real projects (${d.confirmedFraudLabels} fraud + ${d.clearedLabels} cleared verdicts).`
          : (d?.reason || 'AI recalibration checked (ensure FastAPI AI service is running).')
      });
      await loadSyncStatus();
    } catch (err) {
      setBanner({
        ok: false,
        text: err?.response?.data?.message || 'AI model retraining failed'
      });
    } finally {
      setBusyAction('');
    }
  };

  const ai = status?.aiModelStatus || {};
  const modeMeta = MODE_LABELS[ai.trainingMode] || MODE_LABELS.fallback_offline;
  const benchEntries = Object.entries(ai.dynamicBenchmarks || {}).slice(0, 6);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base lg:text-lg font-display font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600" />
            Live Gov Data Sync, CSV Ingestion &amp; AI Calibration
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Ingest OGD India (`data.gov.in`), MoSPI OCMS/CSV works datasets, or World Bank India metadata (no fabricated progress/spend), and recalibrate ML models from real projects &amp; Investigator verdicts.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSyncStatus}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer w-fit"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Telemetry
        </button>
      </div>

      {banner && (
        <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
          banner.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {banner.ok ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Telemetry summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] font-bold uppercase text-slate-500">Real Execution Works</p>
          <p className="text-lg font-extrabold text-slate-900 mt-0.5">{status?.verifiedExecutionCount ?? '—'}</p>
          <p className="text-[11px] text-slate-500">{status?.metadataOnlyCount ?? 0} metadata-only</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] font-bold uppercase text-slate-500">Synced / Imported</p>
          <p className="text-lg font-extrabold text-slate-900 mt-0.5">{status?.liveSyncedProjects ?? '—'}</p>
          <p className="text-[11px] text-slate-500">WB: {status?.worldBankCount ?? 0} • CSV: {status?.csvImportedCount ?? 0}</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] font-bold uppercase text-slate-500">AI Corpus &amp; Verdicts</p>
          <p className="text-lg font-extrabold text-slate-900 mt-0.5">{ai.realProjectCount ?? 0} works</p>
          <p className="text-[11px] text-slate-500">{ai.labeledFeedbackCount ?? 0} investigator labels</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[11px] font-bold uppercase text-slate-500">Live FX &amp; Mode</p>
          <p className="text-sm font-extrabold text-slate-900 mt-1">1 USD = ₹{status?.fxRateInr ?? '84.5'}</p>
          <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded border ${modeMeta.tone}`}>
            {modeMeta.label}
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Live Public API Sync */}
        <form onSubmit={handleLiveSync} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/90 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Database className="w-4 h-4 text-blue-600" />
              1. External Open API Feed Sync
            </h4>
          </div>
          <select
            value={syncSource}
            onChange={(e) => setSyncSource(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
          >
            <option value="worldbank">World Bank India API (Metadata + Live USD/INR)</option>
            <option value="ogd">OGD India (data.gov.in Resource API)</option>
            <option value="all">Both World Bank + OGD India</option>
          </select>

          {(syncSource === 'ogd' || syncSource === 'all') && (
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                value={ogdApiKey}
                onChange={(e) => setOgdApiKey(e.target.value)}
                placeholder="data.gov.in API Key (optional if in .env)"
                className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
              />
              <input
                value={ogdResourceId}
                onChange={(e) => setOgdResourceId(e.target.value)}
                placeholder="OGD Resource ID (e.g. 9ef84268-...)"
                className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={busyAction === 'live'}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busyAction === 'live' ? 'animate-spin' : ''}`} />
            {busyAction === 'live' ? 'Syncing Public APIs...' : 'Sync Live Public Feed'}
          </button>
        </form>

        {/* CSV / JSON Gov Dataset Import */}
        <form onSubmit={handleCsvImport} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/90 space-y-3">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            2. Import OGD / MoSPI CSV or JSON Dataset
          </h4>
          <input
            value={datasetLabel}
            onChange={(e) => setDatasetLabel(e.target.value)}
            placeholder="Dataset source label (e.g. MPLADS Works 2024–25 CSV)"
            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800"
          />
          <input
            type="file"
            accept=".csv,.json"
            onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-semibold file:bg-white file:text-slate-700 hover:file:bg-slate-50"
          />
          <button
            type="submit"
            disabled={busyAction === 'import'}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {busyAction === 'import' ? 'Importing Dataset...' : 'Import Dataset & Recalibrate'}
          </button>
        </form>
      </div>

      {/* ML Corpus Retraining & Dynamic Peer Benchmarks */}
      <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-600" />
              3. Corpus-Calibrated ML &amp; Dynamic Peer Cost Benchmarks
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Retrains `IsolationForest` &amp; `RandomForestClassifier` on real MongoDB projects + closed Investigator verdicts, and replaces static baseline prices with median cohort costs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRetrain}
            disabled={busyAction === 'retrain'}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer flex-shrink-0"
          >
            <Cpu className={`w-3.5 h-3.5 ${busyAction === 'retrain' ? 'animate-spin' : ''}`} />
            {busyAction === 'retrain' ? 'Retraining AI...' : 'Recalibrate AI Models Now'}
          </button>
        </div>

        {benchEntries.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
            {benchEntries.map(([sector, stats]) => (
              <div key={sector} className="bg-white border border-slate-200/90 rounded-lg px-3 py-2 text-xs">
                <p className="font-bold text-slate-800 truncate">{sector}</p>
                <p className="text-slate-600 font-mono text-[11px]">
                  Median ₹{((stats.median || 0) / 1e7).toFixed(1)} Cr (n={stats.sampleCount})
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

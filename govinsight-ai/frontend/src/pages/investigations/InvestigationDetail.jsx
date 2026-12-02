import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Clock, FileText, CheckCircle, AlertTriangle, Send,
  Paperclip, Plus, ExternalLink, Upload, Image as ImageIcon, MapPin, Navigation, X, Download
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout.jsx';
import api from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { readExifGeoFromFile, distanceKm, formatFileSize } from '../../utils/exifGeo.js';

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5001/api').replace(/\/api\/?$/, '');
const resolveEvidenceUrl = (url) => {
  if (!url) return '';
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  if (url.startsWith('/uploads/')) return `${API_ORIGIN}${url}`;
  return url;
};

const demoInv = {
  _id: '1', investigationId: 'INV-00001', title: 'Cost Overrun Investigation — NH-44 Highway', description: 'Investigating significant budget overrun on NH-44 extension. Budget utilization at 76% while physical progress is only 31%.', status: 'Under Review', priority: 'HIGH', decision: 'Pending',
  project: { _id: '1', name: 'NH-44 Highway Extension', projectId: 'GOV-2024-001', riskScore: 87, riskLevel: 'HIGH', state: 'Maharashtra', district: 'Nagpur' },
  anomaly: { type: 'Cost Overrun', severity: 'HIGH', description: 'Budget utilization significantly exceeds physical progress' },
  assignedTo: { name: 'Priya Sharma', email: 'investigator@govinsight.in', role: 'investigator' },
  createdBy: { name: 'Rahul Kumar', email: 'admin@govinsight.in' },
  remarks: [
    { user: { name: 'Rahul Kumar' }, text: 'Initial review shows significant discrepancy between expenditure and physical progress. Needs detailed investigation.', timestamp: '2024-09-10T10:30:00Z' },
    { user: { name: 'Priya Sharma' }, text: 'Requested vendor invoices and site visit reports for the last 6 months. Awaiting documents.', timestamp: '2024-09-11T14:15:00Z' }
  ],
  timeline: [
    { action: 'Investigation Created', description: 'Case opened based on AI risk analysis', timestamp: '2024-09-10T10:00:00Z', user: { name: 'Rahul Kumar' } },
    { action: 'Investigator Assigned', description: 'Assigned to Priya Sharma', timestamp: '2024-09-10T10:30:00Z', user: { name: 'Rahul Kumar' } },
    { action: 'Status changed to Under Review', description: 'Investigator began review', timestamp: '2024-09-11T09:00:00Z', user: { name: 'Priya Sharma' } },
    { action: 'Remark added', description: 'Requested vendor documentation', timestamp: '2024-09-11T14:15:00Z', user: { name: 'Priya Sharma' } }
  ],
  evidence: [],
  createdAt: '2024-09-10T10:00:00Z'
};

export default function InvestigationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [inv, setInv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [remark, setRemark] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [caseStatus, setCaseStatus] = useState('Under Review');
  const [caseDecision, setCaseDecision] = useState('Pending');
  const [decisionRemarks, setDecisionRemarks] = useState('');
  const [assignedToId, setAssignedToId] = useState('');
  const [investigators, setInvestigators] = useState([]);
  const [updatingCase, setUpdatingCase] = useState(false);
  const [caseFeedback, setCaseFeedback] = useState('');

  const [showEvidenceForm, setShowEvidenceForm] = useState(false);
  const [evForm, setEvForm] = useState({
    title: '',
    type: 'Financial Record',
    description: '',
    latitude: '',
    longitude: '',
    locationLabel: '',
    capturedAt: '',
    geoSource: 'EXIF'
  });
  const [evFile, setEvFile] = useState(null);
  const [evPreview, setEvPreview] = useState(null);
  const [evError, setEvError] = useState('');
  const [exifInfo, setExifInfo] = useState(null);
  const [draggingEv, setDraggingEv] = useState(false);
  const [locatingGps, setLocatingGps] = useState(false);
  const [addingEvidence, setAddingEvidence] = useState(false);
  const evFileInputRef = useRef(null);

  useEffect(() => {
    loadInv();
    if (user?.role === 'admin') {
      api.get('/investigations/investigators')
        .then(res => setInvestigators(res.data?.data || []))
        .catch(() => {});
    }
  }, [id, user?.role]);

  const ADMIN_TRIAGE_STATUSES = ['Open', 'Under Review', 'Escalated'];

  const syncCaseControls = (data) => {
    const rawStatus = data?.status || 'Under Review';
    const isInvRole = user?.role === 'investigator';
    setCaseStatus(isInvRole || ADMIN_TRIAGE_STATUSES.includes(rawStatus) ? rawStatus : '');
    setCaseDecision(data?.decision || 'Pending');
    setDecisionRemarks(data?.decisionRemarks || '');
    const fallbackActorId =
      data?.assignedTo?._id
      || (typeof data?.assignedTo === 'string' ? data.assignedTo : '')
      || data?.timeline?.slice().reverse().find(t => t.user?.role === 'investigator')?.user?._id
      || data?.evidence?.find(e => e.uploadedBy?.role === 'investigator')?.uploadedBy?._id
      || '';
    setAssignedToId(fallbackActorId);
  };

  const loadInv = async () => {
    try {
      const res = await api.get(`/investigations/${id}`);
      setInv(res.data.data);
      syncCaseControls(res.data.data);
    } catch {
      setInv(demoInv);
      syncCaseControls(demoInv);
    } finally {
      setLoading(false);
    }
  };

  const addRemark = async () => {
    if (!remark.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/investigations/${id}/remarks`, { text: remark });
      setRemark('');
      await loadInv();
    } catch {
      setInv(prev => ({
        ...prev,
        remarks: [...(prev.remarks || []), { user: { name: user?.name || 'You' }, text: remark, timestamp: new Date().toISOString() }]
      }));
      setRemark('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateCase = async (e) => {
    e.preventDefault();
    setCaseFeedback('');

    const currentAssignedId = inv?.assignedTo?._id || (typeof inv?.assignedTo === 'string' ? inv.assignedTo : '');
    const assignedChanged = Boolean(assignedToId && assignedToId !== currentAssignedId);
    const statusSelected = Boolean(caseStatus && caseStatus !== inv?.status);

    if (!canDecideCase && !caseStatus && !assignedChanged) {
      setCaseFeedback('Select a triage status change or a different investigator to save.');
      setTimeout(() => setCaseFeedback(''), 3000);
      return;
    }

    setUpdatingCase(true);
    try {
      const payload = canDecideCase
        ? { status: caseStatus, decision: caseDecision, decisionRemarks }
        : {
            ...(statusSelected || (caseStatus && ADMIN_TRIAGE_STATUSES.includes(inv?.status)) ? { status: caseStatus } : {}),
            ...(assignedToId ? { assignedTo: assignedToId } : {})
          };
      await api.put(`/investigations/${id}`, payload);
      await loadInv();
      setCaseFeedback('Case update saved.');
    } catch (err) {
      if (err.response) {
        setCaseFeedback(err.response.data?.message || 'Permission denied.');
      } else {
        const chosenInv = investigators.find(i => i._id === assignedToId);
        const nextStatus = caseStatus || inv?.status;
        setInv(prev => ({
          ...prev,
          status: canDecideCase && ['Irregularity Confirmed', 'No Irregularity Found'].includes(caseDecision)
            ? (caseDecision === 'No Irregularity Found' ? 'False Positive' : 'Resolved')
            : nextStatus,
          ...(canDecideCase ? { decision: caseDecision, decisionRemarks } : {}),
          ...(!prev.assignedTo && canDecideCase ? { assignedTo: { name: user?.name || 'Investigator', role: user?.role } } : {}),
          ...(chosenInv ? { assignedTo: chosenInv } : {}),
          timeline: [
            ...(prev.timeline || []),
            { action: caseStatus ? `Status updated: ${caseStatus}` : 'Investigator assigned', description: (canDecideCase && decisionRemarks) || `Status: ${nextStatus}`, timestamp: new Date().toISOString(), user: { name: user?.name || 'Reviewer', role: user?.role } }
          ]
        }));
        setCaseFeedback('Updated local session view.');
      }
    } finally {
      setUpdatingCase(false);
      setTimeout(() => setCaseFeedback(''), 3000);
    }
  };

  const clearEvidenceSelection = (revokable = true) => {
    if (revokable && evPreview) URL.revokeObjectURL(evPreview);
    setEvFile(null);
    setEvPreview(null);
    setExifInfo(null);
    setEvError('');
    if (evFileInputRef.current) evFileInputRef.current.value = '';
  };

  const resetEvidenceForm = (revokable = true) => {
    clearEvidenceSelection(revokable);
    setEvForm({
      title: '',
      type: 'Financial Record',
      description: '',
      latitude: '',
      longitude: '',
      locationLabel: '',
      capturedAt: '',
      geoSource: 'EXIF'
    });
  };

  const handleEvidenceTypeChange = (nextType) => {
    setEvError('');
    if (evFile) {
      const name = evFile.name || '';
      if (nextType === 'Financial Record' && !/\.pdf$/i.test(name)) {
        clearEvidenceSelection(true);
        setEvError('Switched to Financial Report mode: please attach a .pdf file.');
      } else if (nextType === 'Photo' && !/\.(jpe?g|png|webp)$/i.test(name)) {
        clearEvidenceSelection(true);
        setEvError('Switched to Work Photo mode: please attach a .jpg / .jpeg geo-tagged image.');
      }
    }
    setEvForm(f => ({ ...f, type: nextType }));
  };

  const processSelectedEvidenceFile = async (selected) => {
    if (!selected) return;
    setEvError('');
    const name = selected.name || '';
    const isPdf = /\.pdf$/i.test(name) || selected.type === 'application/pdf';
    const isImg = /\.(jpe?g|png|webp)$/i.test(name) || selected.type.startsWith('image/');

    if (evForm.type === 'Financial Record' && !isPdf) {
      setEvError('Financial Report evidence requires a .pdf file (selected file is not a PDF).');
      return;
    }
    if (evForm.type === 'Photo' && !isImg) {
      setEvError('Work / Geo-Tag Image requires a .jpg, .jpeg, .png, or .webp image file.');
      return;
    }
    if (!isPdf && !isImg && !/\.(docx?|txt)$/i.test(name)) {
      setEvError('Unsupported file type. Upload a .pdf report or .jpg/.jpeg/.png/.webp image.');
      return;
    }

    if (evPreview) URL.revokeObjectURL(evPreview);
    setEvFile(selected);
    const derivedTitle = name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    setEvForm(f => ({
      ...f,
      title: f.title.trim() ? f.title : derivedTitle
    }));

    if (isImg) {
      setEvPreview(URL.createObjectURL(selected));
      const geo = await readExifGeoFromFile(selected);
      if (geo.hasGeo) {
        setExifInfo({ found: true, latitude: geo.latitude, longitude: geo.longitude, capturedAt: geo.capturedAt });
        setEvForm(f => ({
          ...f,
          latitude: String(geo.latitude),
          longitude: String(geo.longitude),
          capturedAt: geo.capturedAt || '',
          geoSource: 'EXIF'
        }));
      } else {
        setExifInfo({ found: false, capturedAt: geo.capturedAt || null });
        if (geo.capturedAt) {
          setEvForm(f => ({ ...f, capturedAt: geo.capturedAt }));
        }
      }
    } else {
      setEvPreview(null);
      setExifInfo(null);
    }
  };

  const handleCaptureDeviceGps = () => {
    setEvError('');
    if (!navigator.geolocation) {
      setEvError('Browser geolocation is unavailable on this device. Enter Latitude / Longitude manually.');
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setEvForm(f => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
          capturedAt: f.capturedAt || new Date().toISOString(),
          geoSource: 'GPS'
        }));
        setLocatingGps(false);
      },
      () => {
        setLocatingGps(false);
        setEvError('Unable to read GPS location. Allow location permission or enter coordinates manually.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleAddEvidence = async (e) => {
    e.preventDefault();
    setEvError('');
    if (!evForm.title.trim()) {
      setEvError('Please enter a title for this evidence record.');
      return;
    }
    if (!evFile) {
      setEvError(
        evForm.type === 'Financial Record'
          ? 'Please attach a .pdf financial report file before saving.'
          : evForm.type === 'Photo'
          ? 'Please attach a .jpg / .jpeg work site photo before saving.'
          : 'Please attach a supporting .pdf or image file.'
      );
      return;
    }

    const hasLatLng = evForm.latitude !== '' && evForm.longitude !== '' &&
      Number.isFinite(Number(evForm.latitude)) && Number.isFinite(Number(evForm.longitude));
    if (evForm.latitude !== '' && !hasLatLng) {
      setEvError('Enter both valid numeric Latitude and Longitude coordinates.');
      return;
    }

    setAddingEvidence(true);
    try {
      const formData = new FormData();
      formData.append('file', evFile);
      formData.append('title', evForm.title.trim());
      formData.append('type', evForm.type);
      if (evForm.description.trim()) formData.append('description', evForm.description.trim());
      if (hasLatLng || evForm.locationLabel.trim()) {
        formData.append('geoTag', JSON.stringify({
          ...(hasLatLng ? { latitude: Number(evForm.latitude), longitude: Number(evForm.longitude) } : {}),
          ...(evForm.capturedAt ? { capturedAt: evForm.capturedAt } : {}),
          ...(evForm.locationLabel.trim() ? { locationLabel: evForm.locationLabel.trim() } : {}),
          source: evForm.geoSource || (hasLatLng ? 'MANUAL' : 'GPS')
        }));
      }

      await api.post(`/investigations/${id}/evidence`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      resetEvidenceForm(true);
      setShowEvidenceForm(false);
      await loadInv();
    } catch (err) {
      if (err.response) {
        setEvError(err.response.data?.message || 'Failed to upload evidence file.');
      } else {
        // Offline demo session fallback (preserve preview blob URL for immediate view)
        const localUrl = URL.createObjectURL(evFile);
        setInv(prev => ({
          ...prev,
          evidence: [
            ...(prev.evidence || []),
            {
              _id: String(Date.now()),
              title: evForm.title.trim(),
              type: evForm.type,
              description: evForm.description.trim(),
              fileUrl: localUrl,
              fileName: evFile.name,
              mimeType: evFile.type,
              fileSize: evFile.size,
              ...(hasLatLng || evForm.locationLabel.trim() ? {
                geoTag: {
                  ...(hasLatLng ? { latitude: Number(evForm.latitude), longitude: Number(evForm.longitude) } : {}),
                  ...(evForm.capturedAt ? { capturedAt: evForm.capturedAt } : {}),
                  ...(evForm.locationLabel.trim() ? { locationLabel: evForm.locationLabel.trim() } : {}),
                  source: evForm.geoSource || 'MANUAL'
                }
              } : {}),
              uploadedBy: { name: user?.name || 'Investigator', role: user?.role || 'investigator' },
              createdAt: new Date().toISOString()
            }
          ]
        }));
        resetEvidenceForm(true);
        setShowEvidenceForm(false);
      }
    } finally {
      setAddingEvidence(false);
    }
  };

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><div className="w-10 h-10 border-4 border-royal-500/30 border-t-royal-500 rounded-full animate-spin" /></div></DashboardLayout>;
  if (!inv) return <DashboardLayout><div className="text-center py-16"><p className="text-slate-600">Investigation not found</p></div></DashboardLayout>;

  const statusColors = {
    'Open': 'bg-blue-50 text-blue-700 border-blue-200',
    'Under Review': 'bg-amber-50 text-amber-700 border-amber-200',
    'Evidence Collection': 'bg-purple-50 text-purple-700 border-purple-200',
    'Escalated': 'bg-red-50 text-red-700 border-red-200',
    'Resolved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'False Positive': 'bg-slate-100 text-slate-700 border-slate-200'
  };
  const severityColors = {
    'CRITICAL': 'bg-red-50 text-red-700 border-red-200',
    'HIGH': 'bg-red-50 text-red-700 border-red-200',
    'MEDIUM': 'bg-amber-50 text-amber-700 border-amber-200',
    'LOW': 'bg-emerald-50 text-emerald-700 border-emerald-200'
  };
  const priorityTextColors = {
    'CRITICAL': 'text-red-700',
    'HIGH': 'text-red-600',
    'MEDIUM': 'text-amber-600',
    'LOW': 'text-emerald-600'
  };

  const canUpdateCase = ['admin', 'investigator'].includes(user?.role);
  const canDecideCase = user?.role === 'investigator';
  const canAddEvidence = user?.role === 'investigator';

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex items-start gap-4">
          <button onClick={() => navigate(-1)} className="mt-1 p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"><ArrowLeft className="w-5 h-5" /></button>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1 flex-wrap"><h1 className="text-2xl font-display font-bold text-slate-900">{inv.title}</h1><span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusColors[inv.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>{inv.status}</span></div>
            <p className="text-sm text-slate-600">{inv.investigationId} · Project: {inv.project?.name} · Priority: <span className={`font-semibold ${priorityTextColors[inv.priority?.toUpperCase()] || 'text-amber-600'}`}>{inv.priority}</span></p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold text-slate-900 mb-3">Description</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{inv.description}</p>
            </motion.div>

            {/* Timeline */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold text-slate-900 mb-6">Investigation Timeline</h3>
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-200" />
                <div className="space-y-6">
                  {(inv.timeline || []).map((t, i) => (
                    <div key={i} className="flex gap-4 ml-0">
                      <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 z-10 border-2 border-white shadow-2xs"><Clock className="w-4 h-4 text-blue-600" /></div>
                      <div className="pt-1"><p className="text-sm font-semibold text-slate-900">{t.action}</p><p className="text-xs text-slate-600">{t.description}</p><p className="text-xs text-slate-500 mt-1">{t.user?.name} · {new Date(t.timestamp).toLocaleString('en-IN')}</p></div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Evidence Attachments */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-semibold text-slate-900 flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-blue-600" /> Supporting Evidence ({(inv.evidence || []).length})
                </h3>
                {canAddEvidence && (
                  <button
                    type="button"
                    onClick={() => setShowEvidenceForm(v => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Attach Evidence
                  </button>
                )}
              </div>

              {showEvidenceForm && (
                <form onSubmit={handleAddEvidence} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4 mb-4">
                  {/* Quick Upload Mode Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleEvidenceTypeChange('Financial Record')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                        evForm.type === 'Financial Record'
                          ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500/30'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        evForm.type === 'Financial Record' ? 'bg-blue-600 text-white' : 'bg-rose-50 text-rose-600'
                      }`}>
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Financial Report (.PDF)</p>
                        <p className="text-[11px] text-slate-500">Audit ledger, UC, billing statement</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleEvidenceTypeChange('Photo')}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                        evForm.type === 'Photo'
                          ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500/30'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        evForm.type === 'Photo' ? 'bg-blue-600 text-white' : 'bg-emerald-50 text-emerald-600'
                      }`}>
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Work / Geo-Tag Photo (.JPG)</p>
                        <p className="text-[11px] text-slate-500">Site inspection photo with GPS tag</p>
                      </div>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Evidence Title</label>
                      <input
                        value={evForm.title}
                        onChange={e => setEvForm(f => ({ ...f, title: e.target.value }))}
                        required
                        placeholder={evForm.type === 'Photo' ? 'e.g. Site Pier Construction Photo' : 'e.g. Q3 Financial Audit Report'}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Evidence Category</label>
                      <select
                        value={evForm.type}
                        onChange={e => handleEvidenceTypeChange(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
                      >
                        <option value="Financial Record">Financial Report (.PDF Only)</option>
                        <option value="Photo">Work / Geo-Tag Image (.JPG / Image)</option>
                        <option value="Document">Supporting Document (.PDF / Image)</option>
                        <option value="Statement">Witness / Officer Statement</option>
                        <option value="Communication">Official Communication</option>
                        <option value="Other">Other Forensic Record</option>
                      </select>
                    </div>
                  </div>

                  {/* File Dropzone */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                      {evForm.type === 'Financial Record'
                        ? 'Attach Financial Report File (.pdf)'
                        : evForm.type === 'Photo'
                        ? 'Attach Geo-Tagged Site / Work Image (.jpg, .jpeg, .png, .webp)'
                        : 'Attach Evidence File (.pdf, .jpg, .png, .doc)'}
                    </label>
                    <div
                      onDragOver={(e) => { e.preventDefault(); setDraggingEv(true); }}
                      onDragLeave={() => setDraggingEv(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDraggingEv(false);
                        if (e.dataTransfer.files?.[0]) processSelectedEvidenceFile(e.dataTransfer.files[0]);
                      }}
                      className={`relative border-2 border-dashed rounded-xl p-4 text-center transition-colors ${
                        draggingEv
                          ? 'border-blue-500 bg-blue-50/70'
                          : 'border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/30'
                      }`}
                    >
                      <input
                        ref={evFileInputRef}
                        type="file"
                        accept={
                          evForm.type === 'Financial Record'
                            ? '.pdf,application/pdf'
                            : evForm.type === 'Photo'
                            ? '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'
                            : '.pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.txt'
                        }
                        onChange={(e) => {
                          if (e.target.files?.[0]) processSelectedEvidenceFile(e.target.files[0]);
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                      />
                      {evFile ? (
                        <div className="relative z-20 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                          <div className="flex items-center gap-3 min-w-0">
                            {evPreview ? (
                              <img src={evPreview} alt="Site evidence preview" className="w-16 h-14 object-cover rounded-lg border border-slate-200 flex-shrink-0" />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center flex-shrink-0">
                                <FileText className="w-6 h-6 text-rose-600" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">{evFile.name}</p>
                              <p className="text-[11px] text-slate-500 font-medium">
                                {formatFileSize(evFile.size)} {evFile.type ? `· ${evFile.type}` : ''}
                              </p>
                              {exifInfo?.found && (
                                <p className="text-[11px] font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
                                  <MapPin className="w-3 h-3" /> EXIF GPS Detected: {exifInfo.latitude}, {exifInfo.longitude}
                                </p>
                              )}
                              {exifInfo && !exifInfo.found && (
                                <p className="text-[11px] font-medium text-amber-700 mt-0.5">
                                  No EXIF GPS found in image — attach GPS or site coordinates below
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              clearEvidenceSelection(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer flex-shrink-0"
                          >
                            <X className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      ) : (
                        <div className="py-2 space-y-1.5">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                            {evForm.type === 'Photo' ? <ImageIcon className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                          </div>
                          <p className="text-xs font-bold text-slate-800">
                            {evForm.type === 'Financial Record'
                              ? 'Click or drop Financial Report (.PDF) here'
                              : evForm.type === 'Photo'
                              ? 'Click or drop Geo-Tagged Work Photo (.JPG / .JPEG) here'
                              : 'Click or drop supporting .PDF or image file here'}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {evForm.type === 'Financial Record'
                              ? 'Max 25 MB · PDF audit reports, fund utilization statements, vouchers'
                              : evForm.type === 'Photo'
                              ? 'Max 25 MB · Automatically reads EXIF GPS & capture timestamp from JPG photos'
                              : 'Max 25 MB · PDF, JPG, JPEG, PNG, DOC, DOCX, TXT'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Geo-Tag Coordinates Panel (highlighted for Work Photos, optional for others) */}
                  {(evForm.type === 'Photo' || evForm.latitude || evForm.longitude) && (
                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Work Photo Geo-Tag Metadata
                        </span>
                        <div className="flex items-center gap-2 flex-wrap">
                          {inv.project?.latitude != null && inv.project?.longitude != null && (
                            <span className="text-[10px] font-semibold text-slate-500">
                              Site Ref: {Number(inv.project.latitude).toFixed(4)}, {Number(inv.project.longitude).toFixed(4)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={handleCaptureDeviceGps}
                            disabled={locatingGps}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold cursor-pointer disabled:opacity-60"
                          >
                            <Navigation className="w-3 h-3" /> {locatingGps ? 'Locating...' : 'Capture Device GPS'}
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          type="number"
                          step="any"
                          value={evForm.latitude}
                          onChange={e => setEvForm(f => ({ ...f, latitude: e.target.value, geoSource: 'MANUAL' }))}
                          placeholder="Latitude (e.g. 21.1458)"
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                        <input
                          type="number"
                          step="any"
                          value={evForm.longitude}
                          onChange={e => setEvForm(f => ({ ...f, longitude: e.target.value, geoSource: 'MANUAL' }))}
                          placeholder="Longitude (e.g. 79.0882)"
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                        <input
                          value={evForm.locationLabel}
                          onChange={e => setEvForm(f => ({ ...f, locationLabel: e.target.value }))}
                          placeholder="Site landmark / chainage"
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      {evForm.latitude !== '' && evForm.longitude !== '' && inv.project?.latitude != null && inv.project?.longitude != null && (() => {
                        const dist = distanceKm(
                          Number(evForm.latitude),
                          Number(evForm.longitude),
                          Number(inv.project.latitude),
                          Number(inv.project.longitude)
                        );
                        if (dist === null) return null;
                        const onSite = dist <= 5;
                        return (
                          <p className={`text-[11px] font-semibold ${onSite ? 'text-emerald-700' : 'text-amber-700'}`}>
                            {onSite
                              ? `Location verified: ${dist.toFixed(2)} km from registered project site.`
                              : `Off-site notice: coordinates are ${dist.toFixed(1)} km away from registered project location.`}
                          </p>
                        );
                      })()}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Findings Summary / Inspection Notes</label>
                    <textarea
                      rows={2}
                      value={evForm.description}
                      onChange={e => setEvForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="Summarize key findings, ledger page references, or on-site physical work observations..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {evError && (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                      {evError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => { resetEvidenceForm(true); setShowEvidenceForm(false); }}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addingEvidence || !evFile}
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {addingEvidence ? 'Uploading...' : 'Attach Evidence File'}
                    </button>
                  </div>
                </form>
              )}

              {(inv.evidence || []).length === 0 ? (
                <p className="text-xs text-slate-500 font-medium">No external evidence records attached yet.</p>
              ) : (
                <div className="space-y-3">
                  {inv.evidence.map((ev, idx) => {
                    const resolvedUrl = resolveEvidenceUrl(ev.fileUrl);
                    const fileLabel = ev.fileName || (ev.fileUrl ? ev.fileUrl.split('/').pop() : '');
                    const isImage = ev.type === 'Photo' || /^image\//i.test(ev.mimeType || '') || /\.(jpe?g|png|webp)(\?|$)/i.test(fileLabel);
                    const isPdf = /pdf/i.test(ev.mimeType || '') || /\.pdf(\?|$)/i.test(fileLabel);
                    const hasGeo = ev.geoTag?.latitude != null && ev.geoTag?.longitude != null;
                    const dist = hasGeo && inv.project?.latitude != null && inv.project?.longitude != null
                      ? distanceKm(ev.geoTag.latitude, ev.geoTag.longitude, Number(inv.project.latitude), Number(inv.project.longitude))
                      : null;

                    return (
                      <div key={ev._id || idx} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl flex items-start justify-between gap-3 flex-wrap sm:flex-nowrap">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          {isImage && resolvedUrl ? (
                            <a href={resolvedUrl} target="_blank" rel="noreferrer" className="flex-shrink-0 block">
                              <img src={resolvedUrl} alt={ev.title} className="w-20 h-16 object-cover rounded-lg border border-slate-200 bg-white shadow-2xs" />
                            </a>
                          ) : (
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                              isPdf ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-blue-50 border-blue-200 text-blue-600'
                            }`}>
                              <FileText className="w-5 h-5" />
                            </div>
                          )}

                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-slate-900">{ev.title}</span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">{ev.type}</span>
                              {isPdf && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700">PDF</span>
                              )}
                              {isImage && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">JPG / Image</span>
                              )}
                            </div>

                            {ev.description && <p className="text-xs text-slate-600 leading-relaxed">{ev.description}</p>}

                            <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-slate-500">
                              {fileLabel && <span className="font-mono text-slate-600 truncate max-w-[240px]">{fileLabel}</span>}
                              {ev.fileSize && <span>({formatFileSize(ev.fileSize)})</span>}
                              {ev.uploadedBy?.name && <span>By {ev.uploadedBy.name}</span>}
                            </div>

                            {(hasGeo || ev.geoTag?.locationLabel) && (
                              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                                {hasGeo && (
                                  <a
                                    href={`https://www.google.com/maps?q=${ev.geoTag.latitude},${ev.geoTag.longitude}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                  >
                                    <MapPin className="w-3 h-3" />
                                    {Number(ev.geoTag.latitude).toFixed(4)}, {Number(ev.geoTag.longitude).toFixed(4)} · {ev.geoTag.source || 'GPS'}
                                  </a>
                                )}
                                {ev.geoTag?.locationLabel && (
                                  <span className="text-[10px] font-semibold text-slate-600">{ev.geoTag.locationLabel}</span>
                                )}
                                {dist !== null && (
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    dist <= 5
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}>
                                    {dist.toFixed(1)} km from site
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {resolvedUrl && (
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <a
                              href={resolvedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-blue-600 hover:bg-blue-50 inline-flex items-center gap-1"
                            >
                              {isPdf ? 'Open PDF' : isImage ? 'View Photo' : 'Open'} <ExternalLink className="w-3 h-3" />
                            </a>
                            <a
                              href={resolvedUrl}
                              download={fileLabel || true}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                              title="Download file"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>

            {/* Remarks */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
              <h3 className="text-lg font-display font-semibold text-slate-900 mb-4">Remarks &amp; Notes</h3>
              <div className="space-y-4 mb-6">
                {(inv.remarks || []).map((r, i) => (
                  <div key={i} className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
                    <div className="flex items-center justify-between mb-2"><p className="text-sm font-semibold text-slate-900">{r.user?.name}</p><p className="text-xs text-slate-500">{new Date(r.timestamp).toLocaleString('en-IN')}</p></div>
                    <p className="text-sm text-slate-700">{r.text}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <input value={remark} onChange={e => setRemark(e.target.value)} className="input-field text-sm flex-1" placeholder="Add a remark..." onKeyDown={e => e.key === 'Enter' && addRemark()} />
                <button onClick={addRemark} disabled={submitting} className="btn-primary flex items-center gap-2 text-sm cursor-pointer"><Send className="w-4 h-4" /></button>
              </div>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6">
              <h4 className="text-sm font-bold text-slate-700 mb-4 uppercase tracking-wider">Case Details</h4>
              <div className="space-y-3">
                {(() => {
                  const resolvedInvestigator = inv.assignedTo?.name
                    ? inv.assignedTo
                    : (
                      inv.timeline?.slice().reverse().find(t => t.user?.role === 'investigator')?.user
                      || inv.evidence?.find(e => e.uploadedBy?.role === 'investigator')?.uploadedBy
                      || null
                    );
                  const assignedDisplay = resolvedInvestigator?.name
                    ? `${resolvedInvestigator.name}${resolvedInvestigator.department ? ` (${resolvedInvestigator.department})` : ''}`
                    : 'Unassigned (Triage Queue)';
                  return [
                    { label: 'Status', value: inv.status },
                    { label: 'Priority', value: inv.priority },
                    { label: 'Decision', value: inv.decision || 'Pending' },
                    { label: 'Assigned To', value: assignedDisplay },
                    { label: 'Created By', value: inv.createdBy?.name || 'System' },
                    { label: 'Created', value: new Date(inv.createdAt).toLocaleDateString('en-IN') }
                  ].map((d, i) => <div key={i}><p className="text-xs font-medium text-slate-500">{d.label}</p><p className="text-sm text-slate-900 font-semibold">{d.value}</p></div>);
                })()}
              </div>

              {canUpdateCase && (
                <form onSubmit={handleUpdateCase} className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {canDecideCase ? 'Case Action & Decision' : 'Case Triage & Escalation'}
                  </p>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Update Status</label>
                    <select
                      value={caseStatus}
                      onChange={e => setCaseStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      {!canDecideCase && inv?.status && !ADMIN_TRIAGE_STATUSES.includes(inv.status) && (
                        <option value="">Keep Current Status ({inv.status})</option>
                      )}
                      {(canDecideCase
                        ? ['Open', 'Under Review', 'Evidence Collection', 'Escalated', 'Resolved', 'False Positive']
                        : ADMIN_TRIAGE_STATUSES
                      ).map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  {canDecideCase ? (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">Official Decision</label>
                        <select
                          value={caseDecision}
                          onChange={e => setCaseDecision(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                        >
                          {['Pending', 'Irregularity Confirmed', 'No Irregularity Found', 'Requires Further Review', 'Escalated'].map(dc => (
                            <option key={dc} value={dc}>{dc}</option>
                          ))}
                        </select>
                      </div>
                      <input
                        value={decisionRemarks}
                        onChange={e => setDecisionRemarks(e.target.value)}
                        placeholder="Decision remarks / audit note..."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </>
                  ) : (
                    <>
                      {investigators.length > 0 && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 mb-1">Assign Investigator</label>
                          <select
                            value={assignedToId}
                            onChange={e => setAssignedToId(e.target.value)}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                          >
                            <option value="">Select Investigator...</option>
                            {investigators.map(i => (
                              <option key={i._id} value={i._id}>
                                {i.name} ({i.department || i.email})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 leading-relaxed">
                        Evidence attachment and final forensic verdicts are restricted to the assigned Investigator under Separation of Duties.
                      </p>
                    </>
                  )}
                  <button
                    type="submit"
                    disabled={updatingCase}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> {updatingCase ? 'Updating...' : 'Save Case Update'}
                  </button>
                  {caseFeedback && <p className="text-[11px] font-semibold text-emerald-700">{caseFeedback}</p>}
                </form>
              )}
            </motion.div>

            {inv.anomaly && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6 border border-red-200">
                <h4 className="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">AI Anomaly</h4>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" /><span className="text-sm font-semibold text-slate-900">{inv.anomaly.type}</span></div>
                  <p className="text-xs text-slate-600 leading-relaxed">{inv.anomaly.description}</p>
                  <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full border ${severityColors[inv.anomaly.severity?.toUpperCase()] || severityColors.HIGH}`}>{inv.anomaly.severity}</span>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
